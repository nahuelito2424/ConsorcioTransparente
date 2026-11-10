import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { doc, getDoc, setDoc, updateDoc, writeBatch } from "firebase/firestore";

// Verifica las reglas nuevas de buildings/{id}/units y buildings/{id}/liquidaciones
// (ver docs/superpowers/specs/2026-10-23-web-admin-liquidacion-design.md) contra el
// Firebase Local Emulator Suite. Requiere el emulador de Firestore corriendo — ver
// web/README.md ("firebase emulators:exec --only firestore \"cd web && npm test\"").

let testEnv: RulesTestEnvironment;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: "demo-consorcio-transparente",
    firestore: {
      rules: readFileSync("../firestore.rules", "utf8"),
      host: "127.0.0.1",
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

beforeEach(async () => {
  await testEnv.clearFirestore();
  await testEnv.withSecurityRulesDisabled(async (context) => {
    const db = context.firestore();
    await setDoc(doc(db, "users/admin-a"), { role: "ADMINISTRADOR", buildingId: "building-a" });
    await setDoc(doc(db, "users/admin-b"), { role: "ADMINISTRADOR", buildingId: "building-b" });
    await setDoc(doc(db, "users/encargado-a"), { role: "ENCARGADO", buildingId: "building-a" });
    await setDoc(doc(db, "users/inquilino-a"), {
      role: "INQUILINO",
      buildingId: "building-a",
      expensesAmount: 10000,
    });
  });
});

describe("buildings/{buildingId}/units", () => {
  test("un Administrador de otro edificio no puede leer units de este edificio", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(getDoc(doc(adminB.firestore(), "buildings/building-a/units/u1")));
  });

  test("el Administrador del edificio puede crear una unidad", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      setDoc(doc(adminA.firestore(), "buildings/building-a/units/u1"), {
        label: "4B",
        aliquot: 50,
        tenantUid: "",
        ownerUid: "",
      })
    );
  });

  // El Encargado tiene la misma paridad de escritura que el Administrador en la web,
  // igual que ya tenía en Android (ver isEncargadoOrAdmin() para expenses/tickets).
  test("un Encargado puede escribir units", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(
      setDoc(doc(encargadoA.firestore(), "buildings/building-a/units/u1"), {
        label: "4B",
        aliquot: 50,
        tenantUid: "",
        ownerUid: "",
      })
    );
  });

  test("un Inquilino no puede escribir units", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      setDoc(doc(inquilinoA.firestore(), "buildings/building-a/units/u1"), {
        label: "4B",
        aliquot: 50,
        tenantUid: "",
        ownerUid: "",
      })
    );
  });

  test("una alícuota fuera de 0-100 se rechaza", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertFails(
      setDoc(doc(adminA.firestore(), "buildings/building-a/units/u2"), {
        label: "4B",
        aliquot: 150,
        tenantUid: "",
        ownerUid: "",
      })
    );
    await assertFails(
      setDoc(doc(adminA.firestore(), "buildings/building-a/units/u3"), {
        label: "4B",
        aliquot: -10,
        tenantUid: "",
        ownerUid: "",
      })
    );
  });
});

describe("buildings/{buildingId}/liquidaciones", () => {
  test("el Administrador del edificio puede emitir una liquidación propia", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      setDoc(doc(adminA.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
        period: "2026-10",
        totalExpenses: 0,
        breakdown: [],
        unassignedUnits: [],
        emittedByUid: "admin-a",
      })
    );
  });

  test("un Encargado puede emitir una liquidación", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(
      setDoc(doc(encargadoA.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
        period: "2026-10",
        totalExpenses: 0,
        breakdown: [],
        unassignedUnits: [],
        emittedByUid: "encargado-a",
      })
    );
  });

  test("un Inquilino no puede emitir una liquidación", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      setDoc(doc(inquilinoA.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
        period: "2026-10",
        totalExpenses: 0,
        breakdown: [],
        unassignedUnits: [],
        emittedByUid: "inquilino-a",
      })
    );
  });

  test("un Administrador de otro edificio no puede leer liquidaciones de este edificio", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(getDoc(doc(adminB.firestore(), "buildings/building-a/liquidaciones/2026-10")));
  });

  // El batch real de emitirLiquidacion (useLiquidaciones.ts) escribe
  // users/{tenantUid}.expensesAmount además de liquidaciones/{period} — un test que
  // sólo cubre el segundo documento no prueba que emitir funcione de punta a punta.
  test("el Encargado puede emitir una liquidación completa (batch: expensesAmount + liquidaciones)", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    const batch = writeBatch(encargadoA.firestore());
    batch.update(doc(encargadoA.firestore(), "users/inquilino-a"), { expensesAmount: 12500 });
    batch.set(doc(encargadoA.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
      period: "2026-10",
      totalExpenses: 12500,
      breakdown: [{ unitId: "u1", unitLabel: "4B", tenantUid: "inquilino-a", aliquot: 100, amount: 12500 }],
      unassignedUnits: [],
      emittedByUid: "encargado-a",
    });
    await assertSucceeds(batch.commit());
  });

  test("un Administrador de otro edificio no puede escribir liquidaciones de este edificio", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(
      setDoc(doc(adminB.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
        period: "2026-10",
        totalExpenses: 0,
        breakdown: [],
        unassignedUnits: [],
        emittedByUid: "admin-b",
      })
    );
  });
});

describe("users/{uid} — lectura de otros perfiles", () => {
  // Bug real encontrado al darle a Encargado paridad con Administrador en la web:
  // Unidades/Liquidación resuelven nombres de inquilinos vía una query sobre toda la
  // colección users (useBuildingResidents.ts), y la regla vieja sólo dejaba pasar al
  // propio uid o a isAdmin() — un Encargado se quedaba sin poder leer la lista.
  test("un Encargado puede leer el perfil de otro usuario", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(getDoc(doc(encargadoA.firestore(), "users/inquilino-a")));
  });

  test("un Inquilino no puede leer el perfil de otro usuario", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(getDoc(doc(inquilinoA.firestore(), "users/admin-a")));
  });
});

describe("users/{uid}.expensesAmount — la escritura real que mueve plata", () => {
  // emitirLiquidacion (useLiquidaciones.ts) depende de esta regla preexistente para
  // que un Administrador sólo pueda tocar expensesAmount de inquilinos de su propio
  // edificio. No es una regla nueva de este diff, pero esta feature pasa a apoyarse en
  // ella, así que queda cubierta acá.
  test("un Administrador de otro edificio no puede actualizar expensesAmount de un inquilino ajeno", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(updateDoc(doc(adminB.firestore(), "users/inquilino-a"), { expensesAmount: 999 }));
  });

  test("el Administrador del edificio sí puede actualizar expensesAmount de su propio inquilino", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(updateDoc(doc(adminA.firestore(), "users/inquilino-a"), { expensesAmount: 25000 }));
  });

  // Bug real encontrado en la revisión final: emitirLiquidacion (useLiquidaciones.ts)
  // hace un writeBatch que escribe expensesAmount de cada inquilino con unidad — sin
  // este permiso, un Encargado "emitiendo" la liquidación fallaba apenas hubiera una
  // unidad con inquilino asignado (que es el caso normal), pese a que firestore.rules
  // sí lo dejaba escribir buildings/{id}/liquidaciones/{period}.
  test("el Encargado del edificio puede actualizar expensesAmount de un inquilino (emitir liquidación)", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(updateDoc(doc(encargadoA.firestore(), "users/inquilino-a"), { expensesAmount: 25000 }));
  });

  test("un Encargado de otro edificio no puede actualizar expensesAmount de un inquilino ajeno", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("users/encargado-b"), { role: "ENCARGADO", buildingId: "building-b" });
    });
    const encargadoB = testEnv.authenticatedContext("encargado-b");
    await assertFails(updateDoc(doc(encargadoB.firestore(), "users/inquilino-a"), { expensesAmount: 999 }));
  });
});

// Paridad nueva del rediseño "Bento Grid" de la web: el Encargado gana permisos que
// antes eran sólo de isAdmin() en 3 colecciones, para que pueda crear votaciones,
// moderar el muro y cargar proveedores desde su propio panel (ver VotacionesPage,
// ModeracionMuroPage y ProveedoresAdminPage).
describe("buildings/{buildingId}/votes — paridad de Encargado", () => {
  test("un Encargado puede crear una votación con 2+ opciones", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(
      setDoc(doc(encargadoA.firestore(), "buildings/building-a/votes/v1"), {
        title: "Pintura del palier",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "encargado-a",
      })
    );
  });

  test("una votación con menos de 2 opciones se rechaza", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertFails(
      setDoc(doc(adminA.firestore(), "buildings/building-a/votes/v2"), {
        title: "Tema único",
        description: "",
        options: ["Sí"],
        closesAt: null,
        isClosed: false,
        createdByUid: "admin-a",
      })
    );
  });

  test("un Inquilino no puede crear una votación", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      setDoc(doc(inquilinoA.firestore(), "buildings/building-a/votes/v3"), {
        title: "Tema",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "inquilino-a",
      })
    );
  });
});

describe("buildings/{buildingId}/posts — moderación por Encargado", () => {
  test("un Encargado puede aprobar una publicación pendiente", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p1"), {
        title: "Aviso",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(
      updateDoc(doc(encargadoA.firestore(), "buildings/building-a/posts/p1"), { status: "APROBADO" })
    );
  });

  test("un Inquilino no puede aprobar una publicación", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p2"), {
        title: "Aviso",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      updateDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p2"), { status: "APROBADO" })
    );
  });
});

describe("providers/{providerId} — alta por Encargado", () => {
  test("un Encargado puede dar de alta un proveedor", async () => {
    const encargadoA = testEnv.authenticatedContext("encargado-a");
    await assertSucceeds(
      setDoc(doc(encargadoA.firestore(), "providers/prov1"), {
        name: "Plomería Rodríguez",
        phone: "11-5555-5555",
        category: "PLOMERIA",
      })
    );
  });

  test("un Inquilino no puede dar de alta un proveedor", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      setDoc(doc(inquilinoA.firestore(), "providers/prov2"), {
        name: "Plomería Rodríguez",
        phone: "11-5555-5555",
        category: "PLOMERIA",
      })
    );
  });
});
