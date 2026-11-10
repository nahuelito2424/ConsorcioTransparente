import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc, writeBatch } from "firebase/firestore";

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
    // "ENCARGADO" fue un rol real con paridad total de permisos con ADMINISTRADOR,
    // eliminado del sistema (web y Android, ver CLAUDE.md) porque nunca hubo un
    // permiso real que lo distinguiera. El tipo `Role` de la app ya no permite crear
    // este literal, pero firestore.rules sólo compara strings — un documento viejo
    // (o escrito a mano) con este valor tiene que quedar exactamente como un rol
    // desconocido, sin ningún permiso especial. Este fixture existe sólo para esa
    // prueba de regresión, no representa un rol soportado.
    await setDoc(doc(db, "users/rol-legacy-encargado"), { role: "ENCARGADO", buildingId: "building-a" });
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

  test("un usuario con rol ENCARGADO (eliminado) no puede escribir units", async () => {
    const legacy = testEnv.authenticatedContext("rol-legacy-encargado");
    await assertFails(
      setDoc(doc(legacy.firestore(), "buildings/building-a/units/u1"), {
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
  test("el Administrador puede emitir una liquidación completa (batch: expensesAmount + liquidaciones)", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    const batch = writeBatch(adminA.firestore());
    batch.update(doc(adminA.firestore(), "users/inquilino-a"), { expensesAmount: 12500 });
    batch.set(doc(adminA.firestore(), "buildings/building-a/liquidaciones/2026-10"), {
      period: "2026-10",
      totalExpenses: 12500,
      breakdown: [{ unitId: "u1", unitLabel: "4B", tenantUid: "inquilino-a", aliquot: 100, amount: 12500 }],
      unassignedUnits: [],
      emittedByUid: "admin-a",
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
  test("el Administrador del edificio puede leer el perfil de otro usuario", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(getDoc(doc(adminA.firestore(), "users/inquilino-a")));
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
});

// El rol ENCARGADO llegó a tener, por un tiempo, la misma paridad de permisos que
// ADMINISTRADOR en votes/posts/providers (ver VotacionesPage, ModeracionMuroPage y
// ProveedoresAdminPage) — se eliminó del sistema por completo, así que estas 3
// colecciones ahora son isAdmin() a secas, igual que siempre debieron serlo.
describe("buildings/{buildingId}/votes", () => {
  test("el Administrador puede crear una votación con 2+ opciones", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      setDoc(doc(adminA.firestore(), "buildings/building-a/votes/v1"), {
        title: "Pintura del palier",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "admin-a",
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

  test("el Administrador puede editar el tema de una votación existente", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/votes/v4"), {
        title: "Tema viejo",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "admin-a",
      });
    });
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      updateDoc(doc(adminA.firestore(), "buildings/building-a/votes/v4"), { title: "Tema nuevo" })
    );
  });

  test("el Administrador puede borrar una votación", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/votes/v5"), {
        title: "A borrar",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "admin-a",
      });
    });
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(deleteDoc(doc(adminA.firestore(), "buildings/building-a/votes/v5")));
  });

  test("un usuario con rol ENCARGADO (eliminado) no puede crear una votación", async () => {
    const legacy = testEnv.authenticatedContext("rol-legacy-encargado");
    await assertFails(
      setDoc(doc(legacy.firestore(), "buildings/building-a/votes/v6"), {
        title: "Tema",
        description: "",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "rol-legacy-encargado",
      })
    );
  });
});

describe("buildings/{buildingId}/posts — moderación y edición del propio autor", () => {
  test("el Administrador puede aprobar una publicación pendiente", async () => {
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
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      updateDoc(doc(adminA.firestore(), "buildings/building-a/posts/p1"), { status: "APROBADO" })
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

  // Nuevo: el propio autor puede editar/borrar su publicación mientras siga
  // PENDIENTE (ver MuroPage.tsx, "Tus publicaciones").
  test("el autor puede editar su propia publicación mientras sigue PENDIENTE", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p3"), {
        title: "Aviso original",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertSucceeds(
      updateDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p3"), { title: "Aviso editado" })
    );
  });

  test("el autor NO puede editar su publicación una vez aprobada", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p4"), {
        title: "Ya aprobada",
        body: "...",
        imageUrl: "",
        status: "APROBADO",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      updateDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p4"), { title: "Editada después de aprobada" })
    );
  });

  test("el autor NO puede auto-aprobarse la publicación al editarla", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p5"), {
        title: "Pendiente",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      updateDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p5"), { status: "APROBADO" })
    );
  });

  test("otro Inquilino no puede editar una publicación que no es suya", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("users/inquilino-b"), { role: "INQUILINO", buildingId: "building-a" });
      await setDoc(context.firestore().doc("buildings/building-a/posts/p6"), {
        title: "De otro vecino",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoB = testEnv.authenticatedContext("inquilino-b");
    await assertFails(
      updateDoc(doc(inquilinoB.firestore(), "buildings/building-a/posts/p6"), { title: "Hackeada" })
    );
  });
});

describe("providers/{providerId}", () => {
  test("el Administrador puede dar de alta un proveedor", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      setDoc(doc(adminA.firestore(), "providers/prov1"), {
        name: "Plomería Rodríguez",
        phone: "11-5555-5555",
        category: "Plomería",
      })
    );
  });

  test("el Administrador puede editar y borrar un proveedor", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("providers/prov2"), {
        name: "Nombre viejo",
        phone: "11-0000-0000",
        category: "Gas",
      });
    });
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      updateDoc(doc(adminA.firestore(), "providers/prov2"), { name: "Nombre nuevo" })
    );
    await assertSucceeds(deleteDoc(doc(adminA.firestore(), "providers/prov2")));
  });

  test("un Inquilino no puede dar de alta un proveedor", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(
      setDoc(doc(inquilinoA.firestore(), "providers/prov3"), {
        name: "Plomería Rodríguez",
        phone: "11-5555-5555",
        category: "Plomería",
      })
    );
  });

  test("un usuario con rol ENCARGADO (eliminado) no puede dar de alta un proveedor", async () => {
    const legacy = testEnv.authenticatedContext("rol-legacy-encargado");
    await assertFails(
      setDoc(doc(legacy.firestore(), "providers/prov4"), {
        name: "Plomería Rodríguez",
        phone: "11-5555-5555",
        category: "Plomería",
      })
    );
  });
});

// Feature "Mi perfil" + "Cumpleaños": users/{uid} sigue sin poder leerlo un vecino
// (ahí vive rentAmount/expensesAmount), así que la lista de cumpleaños lee esta
// copia pública sin datos financieros en vez de la colección users.
describe("buildings/{buildingId}/residentProfiles", () => {
  test("un Inquilino puede leer el perfil público de otro vecino del mismo edificio", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/residentProfiles/inquilino-a"), {
        uid: "inquilino-a",
        fullName: "Inés Robledo",
        photoUrl: "",
        birthDate: null,
      });
    });
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("users/inquilino-b"), { role: "INQUILINO", buildingId: "building-a" });
    });
    const inquilinoB = testEnv.authenticatedContext("inquilino-b");
    await assertSucceeds(getDoc(doc(inquilinoB.firestore(), "buildings/building-a/residentProfiles/inquilino-a")));
  });

  test("un usuario de otro edificio no puede leer residentProfiles de este edificio", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/residentProfiles/inquilino-a"), {
        uid: "inquilino-a",
        fullName: "Inés Robledo",
        photoUrl: "",
        birthDate: null,
      });
    });
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(getDoc(doc(adminB.firestore(), "buildings/building-a/residentProfiles/inquilino-a")));
  });

  test("el propio usuario puede escribir su residentProfile", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertSucceeds(
      setDoc(doc(inquilinoA.firestore(), "buildings/building-a/residentProfiles/inquilino-a"), {
        uid: "inquilino-a",
        fullName: "Inés Robledo",
        photoUrl: "https://example.com/foto.jpg",
        birthDate: null,
      })
    );
  });

  test("un Inquilino no puede escribir el residentProfile de otro vecino", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("users/inquilino-b"), { role: "INQUILINO", buildingId: "building-a" });
    });
    const inquilinoB = testEnv.authenticatedContext("inquilino-b");
    await assertFails(
      setDoc(doc(inquilinoB.firestore(), "buildings/building-a/residentProfiles/inquilino-a"), {
        uid: "inquilino-a",
        fullName: "Suplantado",
        photoUrl: "",
        birthDate: null,
      })
    );
  });
});
