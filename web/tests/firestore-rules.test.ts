import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, test } from "vitest";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { deleteDoc, doc, getDoc, setDoc, updateDoc } from "firebase/firestore";

// Verifica reglas de firestore.rules contra el Firebase Local Emulator Suite.
// Requiere el emulador de Firestore corriendo — ver web/README.md
// ("firebase emulators:exec --only firestore \"cd web && npm test\"").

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
      expensesAmount: 0,
    });
    await setDoc(doc(db, "users/propietario-a"), {
      role: "PROPIETARIO",
      buildingId: "building-a",
      expensesAmount: 10000,
      coefficient: 40,
    });
    await setDoc(doc(db, "users/consejero-a"), {
      role: "PROPIETARIO",
      buildingId: "building-a",
      expensesAmount: 15000,
      coefficient: 60,
      councilMember: true,
    });
  });
});

describe("users/{uid} — piso/letra (reemplaza a buildings/{id}/units)", () => {
  test("el propio Inquilino puede escribir su piso y letra", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertSucceeds(
      updateDoc(doc(inquilinoA.firestore(), "users/inquilino-a"), { floor: "4", letter: "B" })
    );
  });

  test("el Administrador del edificio puede escribir piso/letra de un inquilino ajeno", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(
      updateDoc(doc(adminA.firestore(), "users/inquilino-a"), { floor: "4", letter: "B" })
    );
  });

  test("un Administrador de otro edificio no puede escribir piso/letra de un inquilino ajeno", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(
      updateDoc(doc(adminB.firestore(), "users/inquilino-a"), { floor: "4", letter: "B" })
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
  // updateResident (useBuildingResidents.ts, UnidadesPage.tsx) depende de esta regla
  // preexistente para que un Administrador sólo pueda tocar expensesAmount de
  // inquilinos de su propio edificio. No es una regla nueva de este diff, pero esta
  // feature pasa a apoyarse en ella, así que queda cubierta acá.
  test("un Administrador de otro edificio no puede actualizar expensesAmount de un inquilino ajeno", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(updateDoc(doc(adminB.firestore(), "users/inquilino-a"), { expensesAmount: 999 }));
  });

  test("el Administrador del edificio sí puede actualizar expensesAmount de su propio inquilino", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(updateDoc(doc(adminA.firestore(), "users/inquilino-a"), { expensesAmount: 25000 }));
  });
});

describe("users/{uid}.coefficient — coeficiente de copropiedad (Unidades)", () => {
  test("el Administrador del edificio puede cargar el coeficiente de su propio inquilino", async () => {
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(updateDoc(doc(adminA.firestore(), "users/inquilino-a"), { coefficient: 3.5 }));
  });

  test("un Administrador de otro edificio no puede cargar el coeficiente de un inquilino ajeno", async () => {
    const adminB = testEnv.authenticatedContext("admin-b");
    await assertFails(updateDoc(doc(adminB.firestore(), "users/inquilino-a"), { coefficient: 3.5 }));
  });

  test("el propio Inquilino NO puede cambiar su coeficiente", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(updateDoc(doc(inquilinoA.firestore(), "users/inquilino-a"), { coefficient: 50 }));
  });

  // Regresión: la fixture de inquilino-a nunca tuvo `coefficient` (es un campo nuevo,
  // ningún users/{uid} real lo tiene todavía). Comparar contra ese campo ausente sin
  // .get(key, default) en la regla haría fallar esta edición completamente ajena al
  // coeficiente — mismo tipo de bug ya encontrado y corregido en posts/{postId}.
  test("el propio Inquilino puede seguir editando su piso/letra aunque nunca tuvo un coeficiente cargado", async () => {
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertSucceeds(
      updateDoc(doc(inquilinoA.firestore(), "users/inquilino-a"), { floor: "9", letter: "A" })
    );
  });
});

describe("roles de propiedad horizontal — PROPIETARIO, INQUILINO y consejo", () => {
  test("una cuenta nueva sólo puede nacer INQUILINO (nadie se autodeclara propietario)", async () => {
    const nuevo = testEnv.authenticatedContext("nuevo");
    await assertFails(
      setDoc(doc(nuevo.firestore(), "users/nuevo"), { role: "PROPIETARIO", buildingId: "building-a", expensesAmount: 0 })
    );
    await assertSucceeds(
      setDoc(doc(nuevo.firestore(), "users/nuevo"), { role: "INQUILINO", buildingId: "building-a", expensesAmount: 0 })
    );
  });

  test("el inquilino no puede pasarse a PROPIETARIO por su cuenta", async () => {
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertFails(updateDoc(doc(db, "users/inquilino-a"), { role: "PROPIETARIO" }));
  });

  test("el Administrador pasa un inquilino a PROPIETARIO y lo marca como consejero", async () => {
    const db = testEnv.authenticatedContext("admin-a").firestore();
    await assertSucceeds(updateDoc(doc(db, "users/inquilino-a"), { role: "PROPIETARIO", councilMember: true }));
  });

  test("un propietario no puede marcarse a sí mismo como consejero", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertFails(updateDoc(doc(db, "users/propietario-a"), { councilMember: true }));
  });
});

describe("buildings/{buildingId}/votes/{id}/responses — un voto por unidad funcional", () => {
  beforeEach(async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/votes/vu"), {
        title: "Pintura",
        options: ["Sí", "No"],
        closesAt: null,
        isClosed: false,
        createdByUid: "admin-a",
        totalUnits: 2,
        totalCoefficient: 100,
      });
    });
  });

  test("el propietario vota con el coeficiente de su unidad", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertSucceeds(
      setDoc(doc(db, "buildings/building-a/votes/vu/responses/propietario-a"), {
        uid: "propietario-a",
        optionIndex: 0,
        coefficient: 40,
      })
    );
  });

  test("el propietario NO puede inflar el peso de su voto", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertFails(
      setDoc(doc(db, "buildings/building-a/votes/vu/responses/propietario-a"), {
        uid: "propietario-a",
        optionIndex: 0,
        coefficient: 99,
      })
    );
  });

  test("el inquilino (ocupante) NO vota", async () => {
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertFails(
      setDoc(doc(db, "buildings/building-a/votes/vu/responses/inquilino-a"), {
        uid: "inquilino-a",
        optionIndex: 0,
        coefficient: 0,
      })
    );
  });
});

describe("buildings/{buildingId}/payments — expensas del propietario y control del consejo", () => {
  test("el propietario registra el pago de sus expensas", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertSucceeds(
      setDoc(doc(db, "buildings/building-a/payments/propietario-a_2026-12"), {
        uid: "propietario-a",
        period: "2026-12",
        breakdown: { expensas: 10000 },
        amount: 10000,
        method: "TRANSFERENCIA",
        status: "A_VERIFICAR",
        receiptUrl: "x",
      })
    );
  });

  test("el inquilino NO paga expensas al consorcio", async () => {
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertFails(
      setDoc(doc(db, "buildings/building-a/payments/inquilino-a_2026-12"), {
        uid: "inquilino-a",
        period: "2026-12",
        breakdown: { expensas: 0 },
        amount: 0,
        method: "TRANSFERENCIA",
        status: "A_VERIFICAR",
        receiptUrl: "x",
      })
    );
  });

  async function seedPayment() {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/payments/propietario-a_2026-12"), {
        uid: "propietario-a",
        period: "2026-12",
        amount: 10000,
        status: "PAGADO",
      });
    });
  }

  test("un consejero lee los pagos de otros propietarios (art. 2064 CCyC)", async () => {
    await seedPayment();
    const db = testEnv.authenticatedContext("consejero-a").firestore();
    await assertSucceeds(getDoc(doc(db, "buildings/building-a/payments/propietario-a_2026-12")));
  });

  test("un propietario que no es consejero NO lee pagos ajenos", async () => {
    await seedPayment();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("users/propietario-b"), {
        role: "PROPIETARIO",
        buildingId: "building-a",
        expensesAmount: 0,
        coefficient: 0,
      });
    });
    const db = testEnv.authenticatedContext("propietario-b").firestore();
    await assertFails(getDoc(doc(db, "buildings/building-a/payments/propietario-a_2026-12")));
  });
});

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

  // Regresión del bug real: `delete` no tiene `request.resource`, así que la regla
  // vieja (un solo `allow update, delete` que comparaba contra request.resource.data)
  // rechazaba siempre el borrado del propio autor — el cliente lo sacaba de la vista
  // de forma optimista y volvía a aparecer cuando Firestore revertía el cambio.
  test("el autor puede borrar su propia publicación mientras sigue PENDIENTE", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p7"), {
        title: "Pendiente",
        body: "...",
        imageUrl: "",
        status: "PENDIENTE",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertSucceeds(deleteDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p7")));
  });

  test("el autor NO puede borrar su publicación una vez aprobada", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p8"), {
        title: "Ya aprobada",
        body: "...",
        imageUrl: "",
        status: "APROBADO",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const inquilinoA = testEnv.authenticatedContext("inquilino-a");
    await assertFails(deleteDoc(doc(inquilinoA.firestore(), "buildings/building-a/posts/p8")));
  });

  test("el Administrador puede borrar una publicación en cualquier estado", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/posts/p9"), {
        title: "Ya aprobada",
        body: "...",
        imageUrl: "",
        status: "APROBADO",
        authorUid: "inquilino-a",
        authorName: "Inquilino A",
      });
    });
    const adminA = testEnv.authenticatedContext("admin-a");
    await assertSucceeds(deleteDoc(doc(adminA.firestore(), "buildings/building-a/posts/p9")));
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
// (ahí vive expensesAmount), así que la lista de cumpleaños lee esta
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

describe("buildings/{buildingId}/reservations — margen de 24 h (DEF-03)", () => {
  // Arma date/timeSlot en hora de Buenos Aires (UTC-3) para una franja que empieza
  // dentro de `hoursFromNow` horas, redondeado a la hora en punto.
  function slotIn(hoursFromNow: number) {
    const ba = new Date(Date.now() + hoursFromNow * 3600 * 1000 - 3 * 3600 * 1000);
    const pad = (n: number) => String(n).padStart(2, "0");
    const date = `${ba.getUTCFullYear()}-${pad(ba.getUTCMonth() + 1)}-${pad(ba.getUTCDate())}`;
    const h = ba.getUTCHours();
    return { date, timeSlot: `${pad(h)}:00-${pad((h + 4) % 24)}:00` };
  }

  async function seedReservation(id: string, hoursFromNow: number) {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), `buildings/building-a/reservations/${id}`), {
        spaceName: "SUM",
        ...slotIn(hoursFromNow),
        reservedByUid: "inquilino-a",
        reservedByName: "Inés",
      });
    });
  }

  test("el inquilino cancela su reserva con más de 24 h de anticipación", async () => {
    await seedReservation("r1", 72);
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertSucceeds(deleteDoc(doc(db, "buildings/building-a/reservations/r1")));
  });

  test("el inquilino NO puede cancelar su reserva con menos de 24 h", async () => {
    await seedReservation("r2", 5);
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertFails(deleteDoc(doc(db, "buildings/building-a/reservations/r2")));
  });

  test("el inquilino NO puede editar su reserva con menos de 24 h", async () => {
    await seedReservation("r3", 5);
    const db = testEnv.authenticatedContext("inquilino-a").firestore();
    await assertFails(updateDoc(doc(db, "buildings/building-a/reservations/r3"), { spaceName: "Parrilla" }));
  });

  test("el Administrador puede cancelar aunque falten menos de 24 h", async () => {
    await seedReservation("r4", 5);
    const db = testEnv.authenticatedContext("admin-a").firestore();
    await assertSucceeds(deleteDoc(doc(db, "buildings/building-a/reservations/r4")));
  });
});

describe("fondo de reserva — reserveFundMovements y expensasLiquidaciones", () => {
  const movement = (over: Record<string, unknown>) => ({
    type: "CONTRIBUCION",
    amount: 1000,
    period: "2026-12",
    description: "Aporte",
    receiptUrl: "",
    createdByUid: "admin-a",
    ...over,
  });

  test("el Administrador registra el aporte del período", async () => {
    const db = testEnv.authenticatedContext("admin-a").firestore();
    await assertSucceeds(setDoc(doc(db, "buildings/building-a/reserveFundMovements/2026-12"), movement({})));
  });

  test("el Administrador sobreescribe el aporte del mismo período al recalcular", async () => {
    const db = testEnv.authenticatedContext("admin-a").firestore();
    await setDoc(doc(db, "buildings/building-a/reserveFundMovements/2026-12"), movement({}));
    await assertSucceeds(
      setDoc(doc(db, "buildings/building-a/reserveFundMovements/2026-12"), movement({ amount: 1500 }))
    );
  });

  test("un retiro sin comprobante se rechaza", async () => {
    const db = testEnv.authenticatedContext("admin-a").firestore();
    await assertFails(setDoc(doc(db, "buildings/building-a/reserveFundMovements/r1"), movement({ type: "RETIRO" })));
    await assertSucceeds(
      setDoc(doc(db, "buildings/building-a/reserveFundMovements/r2"), movement({ type: "RETIRO", receiptUrl: "x" }))
    );
  });

  test("un propietario lee el fondo pero no puede registrar movimientos", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertSucceeds(getDoc(doc(db, "buildings/building-a/reserveFundMovements/2026-12")));
    await assertFails(
      setDoc(doc(db, "buildings/building-a/reserveFundMovements/x"), movement({ createdByUid: "propietario-a" }))
    );
  });

  async function seedLiquidacion() {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await setDoc(context.firestore().doc("buildings/building-a/expensasLiquidaciones/propietario-a_2026-12"), {
        uid: "propietario-a",
        period: "2026-12",
        share: 10000,
        reserveContribution: 250,
        individual: 0,
        total: 10250,
      });
    });
  }

  test("el propietario lee su propio desglose, otro propietario no", async () => {
    await seedLiquidacion();
    const own = testEnv.authenticatedContext("propietario-a").firestore();
    await assertSucceeds(getDoc(doc(own, "buildings/building-a/expensasLiquidaciones/propietario-a_2026-12")));
    const other = testEnv.authenticatedContext("consejero-a").firestore();
    await assertFails(getDoc(doc(other, "buildings/building-a/expensasLiquidaciones/propietario-a_2026-12")));
  });

  test("un no-administrador no puede escribir un desglose", async () => {
    const db = testEnv.authenticatedContext("propietario-a").firestore();
    await assertFails(
      setDoc(doc(db, "buildings/building-a/expensasLiquidaciones/propietario-a_2026-12"), {
        uid: "propietario-a",
        period: "2026-12",
        total: 1,
      })
    );
  });
});
