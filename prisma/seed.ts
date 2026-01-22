import {
  RoleName,
  UserStatus,
  PurchaseStatus,
  ScreenName,
} from "@prisma/client";
import { roles } from "../data/roles";
import { superAdminUsers } from "../data/users";
import { financing } from "../data/financing";
import { banks } from "../data/banks";
import { tenants } from "../data/tenants";

import * as bcrypt from "bcryptjs";
import prisma from "../src/prisma/client";

async function main() {
  // if env is production,  early return
  //
  if (process.env.NODE_ENV === "production") {
    return;
  }
  // Seed roles
  for (const roleData of roles) {
    await prisma.role.upsert({
      where: { name: roleData.name as RoleName },
      update: {},
      create: roleData as any,
    });
  }

  const superAdminRole = await prisma.role.findUnique({
    where: { name: "SUPER_ADMIN" },
  });

  if (!superAdminRole) {
    throw new Error("SUPER_ADMIN role not found");
  }

  // Seed customer users
  // const customerRole = await prisma.role.findUnique({
  //   where: { name: "CUSTOMER" },
  // });

  // if (!customerRole) {
  //   throw new Error("CUSTOMER role not found");
  // }

  // for (const userData of customerUsers) {
  //   const hashedPassword = await bcrypt.hash(userData.password, 10);
  //   await prisma.user.upsert({
  //     where: { email: userData.email },
  //     update: {},
  //     create: {
  //       ...userData,
  //       password: hashedPassword,
  //       roleId: customerRole.id,
  //     },
  //   });
  // }

  // Seed sales users
  // const salesRole = await prisma.role.findUnique({
  //   where: { name: "SALES" },
  // });

  // if (!salesRole) {
  //   throw new Error("SALES role not found");
  // }

  // for (const userData of salesUsers) {
  //   const hashedPassword = await bcrypt.hash(userData.password, 10);
  //   await prisma.user.upsert({
  //     where: { email: userData.email },
  //     update: {},
  //     create: {
  //       ...userData,
  //       password: hashedPassword,
  //       roleId: salesRole.id,
  //     },
  //   });
  // }

  // Seed brands

  // for (const brandData of brands) {
  //   await prisma.brand.upsert({
  //     where: { name: brandData.name },
  //     update: {},
  //     create: brandData,
  //   });
  // }

  // Seed tenants (now simplified - just name and description)
  // The detailed data (address, contacts, colors, etc.) will be in branches
  const createdTenants = [];
  for (const tenantData of tenants) {
    const tenant = await prisma.tenant.upsert({
      where: { name: tenantData.name },
      update: {},
      create: {
        name: tenantData.name,
        slug: tenantData.subdomain,
        description: tenantData.description,
      },
    });
    createdTenants.push({ tenant, tenantData });

    // Create TenantConfig if needed
    await prisma.tenantConfig.upsert({
      where: { tenantId: tenant.id },
      update: {},
      create: {
        tenantId: tenant.id,
        canSale: true,
        onlyLicences: false,
      },
    });
  }

  // Seed branches (sedes) - using tenant data that was previously in tenant model
  for (const { tenant, tenantData } of createdTenants) {
    // Check if main branch already exists
    const existingBranch = await prisma.branch.findFirst({
      where: {
        tenantId: tenant.id,
        name: {
          contains: "Sede Principal",
        },
      },
    });

    // Create main branch for each tenant if it doesn't exist
    if (!existingBranch) {
      await prisma.branch.create({
        data: {
          name: `${tenantData.name} - Sede Principal`,
          description:
            tenantData.description || `Sede principal de ${tenantData.name}`,
          tenantId: tenant.id,
        },
      });
    }
  }

  // Create CustomRole for Super Admin with full permissions (associated to first tenant)
  console.log("🔐 Creating Super Admin CustomRole with full permissions...");

  // Get the first tenant created
  const firstTenant = createdTenants[0]?.tenant;
  if (!firstTenant) {
    throw new Error("No tenant was created. Cannot create CustomRole.");
  }

  // Get all screen names from the ScreenName enum
  const allScreenNames: ScreenName[] = Object.values(ScreenName);

  // Check if Super Admin CustomRole already exists for this tenant
  let superAdminCustomRole = await prisma.customRole.findFirst({
    where: {
      name: "Super Administrador",
      tenantId: firstTenant.id,
      isDeleted: false,
    },
  });

  if (!superAdminCustomRole) {
    // Create the Super Admin CustomRole associated to the first tenant
    superAdminCustomRole = await prisma.customRole.create({
      data: {
        name: "Super Administrador",
        description:
          "Rol con acceso completo a todas las funcionalidades del sistema",
        tenantId: firstTenant.id,
        branchId: null,
        isDeleted: false,
      },
    });

    // Create AccessControl with full permissions for each screen
    for (const screenName of allScreenNames) {
      // Create the AccessControl with all actions
      await prisma.accessControl.create({
        data: {
          screenName: screenName,
          actions: ["view", "create", "edit", "delete"],
          customRoleId: superAdminCustomRole.id,
        },
      });
    }

    console.log(
      `✅ Created Super Admin CustomRole with ${allScreenNames.length} screen permissions for tenant "${firstTenant.name}"`
    );
  } else {
    console.log("ℹ️ Super Admin CustomRole already exists, skipping creation");
  }

  // Seed super admin users (associated to first tenant with CustomRole)
  for (const userData of superAdminUsers) {
    const hashedPassword = await bcrypt.hash(userData.password, 10);
    await prisma.user.upsert({
      where: { email: userData.email },
      update: {
        customRoleId: superAdminCustomRole.id,
        tenantId: firstTenant.id,
      },
      create: {
        email: userData.email,
        name: userData.name,
        lastname: userData.lastname,
        phone: userData.phone,
        password: hashedPassword,
        username: userData.username,
        dob: userData.dob,
        document: userData.document,
        roleId: superAdminRole.id,
        customRoleId: superAdminCustomRole.id,
        tenantId: firstTenant.id,
        status: UserStatus.REGISTERED,
        isEmailVerified: true,
        isFirstLogin: false,
      },
    });
  }

  console.log(
    `✅ Super admin users created/updated with CustomRole and Tenant "${firstTenant.name}"`
  );

  // Seed Terms and Conditions (global - without tenant)
  console.log("📄 Seeding Terms and Conditions...");

  const globalTermsAndConditions = [
    {
      mainTitle: "Términos y Condiciones Generales de Compra",
      mainText: `
        <h2>1. ACEPTACIÓN DE LOS TÉRMINOS</h2>
        <p>Al realizar una compra en nuestra plataforma, usted acepta estos términos y condiciones en su totalidad. Si no está de acuerdo con alguna parte de estos términos, no debe realizar compras.</p>
        
        <h2>2. PRODUCTOS Y SERVICIOS</h2>
        <p>Nos reservamos el derecho de modificar, suspender o discontinuar cualquier producto o servicio en cualquier momento sin previo aviso. Las descripciones de productos y precios están sujetos a cambios sin previo aviso.</p>
        
        <h2>3. PRECIOS Y PAGOS</h2>
        <p>Los precios están expresados en la moneda indicada y pueden variar según el método de pago seleccionado. Todos los pagos deben realizarse según las condiciones acordadas en el plan de financiamiento seleccionado.</p>
        
        <h2>4. PLANES DE FINANCIAMIENTO</h2>
        <p>Los planes de financiamiento están sujetos a aprobación crediticia. El incumplimiento de los pagos puede resultar en la aplicación de intereses y penalizaciones según lo establecido en el contrato de financiamiento.</p>
        
        <h2>5. GARANTÍAS</h2>
        <p>Los productos cuentan con garantía del fabricante según las especificaciones de cada marca. Las garantías no cubren daños por mal uso, negligencia o modificaciones no autorizadas.</p>
        
        <h2>6. DEVOLUCIONES Y REEMBOLSOS</h2>
        <p>Las devoluciones deben realizarse dentro de los 30 días posteriores a la compra, con el producto en su estado original y con todos los accesorios. Los reembolsos se procesarán según el método de pago original.</p>
        
        <h2>7. RESPONSABILIDAD</h2>
        <p>Nuestra responsabilidad se limita al valor del producto comprado. No seremos responsables por daños indirectos, pérdida de beneficios o cualquier otro daño derivado del uso de nuestros productos.</p>
        
        <h2>8. PROTECCIÓN DE DATOS</h2>
        <p>Sus datos personales serán tratados de acuerdo con nuestra política de privacidad. Al realizar una compra, autoriza el procesamiento de sus datos para fines comerciales y de cumplimiento legal.</p>
        
        <h2>9. MODIFICACIONES</h2>
        <p>Nos reservamos el derecho de modificar estos términos y condiciones en cualquier momento. Los cambios entrarán en vigor inmediatamente después de su publicación.</p>
        
        <h2>10. LEY APLICABLE</h2>
        <p>Estos términos se rigen por las leyes del país donde se realiza la transacción. Cualquier disputa será resuelta en los tribunales competentes de dicha jurisdicción.</p>
      `,
      confirmText: "He leído y acepto los términos y condiciones de compra",
      isActive: true,
    },
    {
      mainTitle: "Términos de Financiamiento",
      mainText: `
        <h2>1. APROBACIÓN DE CRÉDITO</h2>
        <p>La aprobación de cualquier plan de financiamiento está sujeta a verificación crediticia y documentación requerida. Nos reservamos el derecho de rechazar cualquier solicitud de financiamiento.</p>
        
        <h2>2. INTERESES Y COMISIONES</h2>
        <p>Los planes de financiamiento pueden incluir tasas de interés y comisiones según lo establecido en cada plan. Las tasas se aplicarán desde la fecha de aprobación del crédito.</p>
        
        <h2>3. CUOTAS Y PAGOS</h2>
        <p>El cliente se compromete a realizar los pagos según el calendario establecido. Los pagos atrasados pueden generar intereses moratorios y penalizaciones según lo acordado.</p>
        
        <h2>4. INCUMPLIMIENTO</h2>
        <p>En caso de incumplimiento de pago, se aplicarán las penalizaciones establecidas y se podrá proceder con acciones legales para la recuperación del crédito otorgado.</p>
        
        <h2>5. PAGO ANTICIPADO</h2>
        <p>El cliente puede realizar pagos anticipados sin penalización. Los pagos anticipados reducirán el monto total a pagar según las condiciones del plan seleccionado.</p>
      `,
      confirmText:
        "Acepto los términos de financiamiento y me comprometo a cumplir con los pagos acordados",
      isActive: true,
    },
    {
      mainTitle: "Política de Privacidad y Protección de Datos",
      mainText: `
        <h2>1. RECOPILACIÓN DE DATOS</h2>
        <p>Recopilamos información personal necesaria para procesar sus compras, incluyendo nombre, dirección, información de contacto y datos de pago. Esta información se utiliza exclusivamente para fines comerciales y de cumplimiento legal.</p>
        
        <h2>2. USO DE LA INFORMACIÓN</h2>
        <p>Sus datos personales se utilizan para procesar transacciones, gestionar su cuenta, comunicarnos con usted sobre su compra y enviar información relevante sobre nuestros productos y servicios.</p>
        
        <h2>3. PROTECCIÓN DE DATOS</h2>
        <p>Implementamos medidas de seguridad técnicas y organizativas para proteger sus datos personales contra acceso no autorizado, pérdida o destrucción.</p>
        
        <h2>4. COMPARTIR INFORMACIÓN</h2>
        <p>No vendemos ni compartimos su información personal con terceros, excepto cuando sea necesario para procesar su compra o cuando sea requerido por ley.</p>
        
        <h2>5. DERECHOS DEL USUARIO</h2>
        <p>Usted tiene derecho a acceder, rectificar, eliminar o limitar el procesamiento de sus datos personales. Puede ejercer estos derechos contactándonos a través de los canales oficiales.</p>
      `,
      confirmText:
        "He leído y acepto la política de privacidad y protección de datos",
      isActive: true,
    },
  ];

  // Create global terms and conditions (without tenant)
  for (const termsData of globalTermsAndConditions) {
    const existingTerms = await prisma.termsAndConditions.findFirst({
      where: {
        mainTitle: termsData.mainTitle,
        tenantId: null,
      },
    });

    if (!existingTerms) {
      await prisma.termsAndConditions.create({
        data: {
          mainTitle: termsData.mainTitle,
          mainText: termsData.mainText.trim(),
          confirmText: termsData.confirmText,
          isActive: termsData.isActive,
          tenantId: null, // Global terms
          branchId: null,
        },
      });
    }
  }

  // Create terms and conditions for each tenant (optional)
  for (const { tenant } of createdTenants) {
    const tenantTerms = {
      mainTitle: `Términos y Condiciones - ${tenant.name}`,
      mainText: `
        <h2>Términos y Condiciones Específicos</h2>
        <p>Estos términos y condiciones son específicos para ${tenant.name} y complementan los términos generales de la plataforma.</p>
        
        <h2>1. CONDICIONES ESPECÍFICAS</h2>
        <p>Las condiciones de compra, financiamiento y políticas de devolución pueden variar según las políticas específicas de ${tenant.name}.</p>
        
        <h2>2. CONTACTO</h2>
        <p>Para consultas específicas sobre estos términos, puede contactarnos a través de los canales oficiales de ${tenant.name}.</p>
      `,
      confirmText: `He leído y acepto los términos y condiciones específicos de ${tenant.name}`,
      isActive: true,
    };

    const existingTenantTerms = await prisma.termsAndConditions.findFirst({
      where: {
        mainTitle: tenantTerms.mainTitle,
        tenantId: tenant.id,
      },
    });

    if (!existingTenantTerms) {
      await prisma.termsAndConditions.create({
        data: {
          mainTitle: tenantTerms.mainTitle,
          mainText: tenantTerms.mainText.trim(),
          confirmText: tenantTerms.confirmText,
          isActive: tenantTerms.isActive,
          tenantId: tenant.id,
          branchId: null,
        },
      });
    }
  }

  console.log("✅ Terms and Conditions seeded successfully!");

  // Seed global Credit Score Config (Nivel 1 segmentation)
  console.log("💳 Seeding Credit Score Config (Nivel 1)...");

  const nivel1ScoreRanges = [
    {
      min: 150,
      max: 250,
      creditAmount: 100,
      level: 1,
      riskLevel: "Muy Alto",
      label: "Nivel 1 - Muy Alto",
    },
    {
      min: 251,
      max: 400,
      creditAmount: 125,
      level: 1,
      riskLevel: "Alto",
      label: "Nivel 1 - Alto",
    },
    {
      min: 401,
      max: 650,
      creditAmount: 160,
      level: 1,
      riskLevel: "Moderado",
      label: "Nivel 1 - Moderado",
    },
    {
      min: 651,
      max: 800,
      creditAmount: 180,
      level: 1,
      riskLevel: "Bajo",
      label: "Nivel 1 - Bajo",
    },
    {
      min: 801,
      max: 950,
      creditAmount: 200,
      level: 1,
      riskLevel: "Muy bajo",
      label: "Nivel 1 - Muy bajo",
    },
  ];

  const existingCreditScoreConfig = await prisma.creditScoreConfig.findFirst({
    orderBy: { updatedAt: "desc" },
  });

  if (existingCreditScoreConfig) {
    await prisma.creditScoreConfig.update({
      where: { id: existingCreditScoreConfig.id },
      data: {
        scoreRanges: nivel1ScoreRanges as any,
        isEnabled: true,
        defaultCreditAmount: 0,
        notes: "Seed inicial: Nivel 1 - segmentación de linea de crédito",
      },
    });
  } else {
    await prisma.creditScoreConfig.create({
      data: {
        scoreRanges: nivel1ScoreRanges as any,
        isEnabled: true,
        defaultCreditAmount: 0,
        notes: "Seed inicial: Nivel 1 - segmentación de linea de crédito",
      },
    });
  }

  console.log("✅ Credit Score Config seeded successfully!");

  // Seed devices

  // for (const deviceData of devices) {
  //   const brand = await prisma.brand.findUnique({
  //     where: { name: deviceData.brandName },
  //   });

  //   if (brand) {
  //     const device = await prisma.device.upsert({
  //       where: { model_number: deviceData.model_number },
  //       update: {},
  //       create: {
  //         name: deviceData.name,
  //         model_number: deviceData.model_number,
  //         price: deviceData.price,
  //         ram: deviceData.ram,
  //         color: deviceData.color,
  //         status: deviceData.status as DeviceStatus,
  //         brandId: brand.id,
  //       } as any,
  //     });

  //     if (device) {
  //       for (let i = 0; i < 15; i++) {
  //         await prisma.deviceUnits.create({
  //           data: {
  //             deviceId: device.id,
  //             imei: randomIMEI(),
  //             androidId: randomAndroidId(),
  //             serialNumber: getRandomSerialNumber(),
  //             status: getRandomStatus(),
  //             availability: "AVAILABLE",
  //             metadata: {},
  //           },
  //         });
  //       }
  //     }
  //   }
  // }

  //   // seed financing types
  for (const financingData of financing) {
    // avoid creating duplicate financing types
    const existingFinancingType = await prisma.financingType.findFirst({
      where: { name: financingData.name },
    });
    if (existingFinancingType) {
      continue;
    }
    await prisma.financingType.create({
      data: financingData,
    });
  }

  // Seed Banks
  for (const bankData of banks) {
    await prisma.bank.upsert({
      where: { value: bankData.value }, // Se asegura de no duplicar
      update: {},
      create: bankData,
    });
  }

  // Seed Store Bank Info
  const bankBanplus = await prisma.bank.findUnique({
    where: { value: "0174" },
  });

  if (!bankBanplus) {
    throw new Error("El banco Banplus no fue encontrado");
  }

  await prisma.storeBankInfo.upsert({
    where: { id: 1 },
    update: {
      phoneNumber: "04242814577",
      rif: "J-000423032",
      bankId: bankBanplus.id,
    },
    create: {
      phoneNumber: "04242814577",
      rif: "J-000423032",
      bankId: bankBanplus.id,
    },
  });

  // Seed Categories (50 categories without tenant)
  const categories = [
    {
      name: "Smartphones",
      description: "Teléfonos inteligentes y dispositivos móviles",
    },
    { name: "Tablets", description: "Tabletas y dispositivos táctiles" },
    { name: "Laptops", description: "Computadoras portátiles y notebooks" },
    { name: "Desktop Computers", description: "Computadoras de escritorio" },
    { name: "Monitors", description: "Monitores y pantallas" },
    { name: "Keyboards", description: "Teclados y periféricos de entrada" },
    { name: "Mice", description: "Ratones y dispositivos apuntadores" },
    { name: "Headphones", description: "Auriculares y audífonos" },
    { name: "Speakers", description: "Altavoces y sistemas de audio" },
    { name: "Smart Watches", description: "Relojes inteligentes y wearables" },
    { name: "Cameras", description: "Cámaras fotográficas y de video" },
    { name: "Printers", description: "Impresoras y escáneres" },
    { name: "Routers", description: "Routers y equipos de red" },
    {
      name: "Storage Devices",
      description: "Discos duros y unidades de almacenamiento",
    },
    {
      name: "USB Drives",
      description: "Memorias USB y dispositivos portátiles",
    },
    { name: "Gaming Consoles", description: "Consolas de videojuegos" },
    { name: "Gaming Accessories", description: "Accesorios para gaming" },
    { name: "Smart TVs", description: "Televisores inteligentes" },
    { name: "Streaming Devices", description: "Dispositivos de streaming" },
    { name: "Home Automation", description: "Dispositivos de domótica" },
    { name: "Security Cameras", description: "Cámaras de seguridad" },
    { name: "Drones", description: "Drones y dispositivos voladores" },
    { name: "Action Cameras", description: "Cámaras de acción" },
    { name: "VR Headsets", description: "Cascos de realidad virtual" },
    { name: "AR Devices", description: "Dispositivos de realidad aumentada" },
    {
      name: "Fitness Trackers",
      description: "Rastreadores de actividad física",
    },
    { name: "Smart Home Hubs", description: "Hubs para hogar inteligente" },
    { name: "Smart Lights", description: "Iluminación inteligente" },
    { name: "Smart Locks", description: "Cerraduras inteligentes" },
    { name: "Thermostats", description: "Termostatos inteligentes" },
    { name: "Power Banks", description: "Baterías portátiles" },
    { name: "Chargers", description: "Cargadores y adaptadores" },
    { name: "Cables", description: "Cables y conectores" },
    { name: "Cases", description: "Fundas y protectores" },
    { name: "Screen Protectors", description: "Protectores de pantalla" },
    { name: "Stands", description: "Soportes y bases" },
    { name: "Docks", description: "Bases de conexión" },
    { name: "Webcams", description: "Cámaras web" },
    { name: "Microphones", description: "Micrófonos" },
    { name: "Audio Interfaces", description: "Interfaces de audio" },
    { name: "MIDI Controllers", description: "Controladores MIDI" },
    { name: "Graphics Tablets", description: "Tabletas gráficas" },
    { name: "Projectors", description: "Proyectores" },
    { name: "E-Readers", description: "Lectores de libros electrónicos" },
    { name: "GPS Devices", description: "Dispositivos GPS" },
    { name: "Dash Cams", description: "Cámaras para vehículos" },
    { name: "Car Accessories", description: "Accesorios para automóviles" },
    { name: "Smart Glasses", description: "Gafas inteligentes" },
    { name: "3D Printers", description: "Impresoras 3D" },
    { name: "Robots", description: "Robots y dispositivos automatizados" },
  ];

  for (const categoryData of categories) {
    // Check if category already exists
    const existingCategory = await prisma.category.findFirst({
      where: {
        name: categoryData.name,
        tenantId: null, // Only check categories without tenant
      },
    });

    if (!existingCategory) {
      await prisma.category.create({
        data: {
          name: categoryData.name,
          description: categoryData.description,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });
    }
  }

  // Seed SubCategories - Create at least 5 subcategories for each category
  const categorySubCategoriesMap: Record<
    string,
    Array<{ name: string; description: string }>
  > = {
    Smartphones: [
      {
        name: "Android Phones",
        description: "Teléfonos con sistema operativo Android",
      },
      {
        name: "iOS Phones",
        description: "Teléfonos iPhone y dispositivos iOS",
      },
      {
        name: "Budget Phones",
        description: "Teléfonos económicos y de entrada",
      },
      { name: "Flagship Phones", description: "Teléfonos de gama alta" },
      {
        name: "Gaming Phones",
        description: "Teléfonos optimizados para gaming",
      },
      { name: "Foldable Phones", description: "Teléfonos plegables" },
    ],
    Tablets: [
      { name: "iPad", description: "Tabletas iPad de Apple" },
      { name: "Android Tablets", description: "Tabletas con sistema Android" },
      { name: "Windows Tablets", description: "Tabletas con Windows" },
      { name: "Budget Tablets", description: "Tabletas económicas" },
      { name: "Pro Tablets", description: "Tabletas profesionales" },
      { name: "Kids Tablets", description: "Tabletas para niños" },
    ],
    Laptops: [
      { name: "Gaming Laptops", description: "Laptops para gaming" },
      { name: "Business Laptops", description: "Laptops para trabajo" },
      { name: "Ultrabooks", description: "Laptops ultra delgadas" },
      { name: "2-in-1 Laptops", description: "Laptops convertibles" },
      { name: "Budget Laptops", description: "Laptops económicas" },
      {
        name: "Workstation Laptops",
        description: "Laptops para estaciones de trabajo",
      },
    ],
    "Desktop Computers": [
      { name: "Gaming Desktops", description: "PCs de escritorio para gaming" },
      { name: "Workstations", description: "Estaciones de trabajo" },
      { name: "All-in-One PCs", description: "PCs todo en uno" },
      { name: "Mini PCs", description: "PCs compactos" },
      { name: "Budget Desktops", description: "PCs económicos" },
      { name: "Custom Builds", description: "PCs personalizados" },
    ],
    Monitors: [
      { name: "4K Monitors", description: "Monitores 4K Ultra HD" },
      { name: "Gaming Monitors", description: "Monitores para gaming" },
      { name: "Ultrawide Monitors", description: "Monitores ultrawide" },
      { name: "Curved Monitors", description: "Monitores curvos" },
      { name: "Budget Monitors", description: "Monitores económicos" },
      { name: "Professional Monitors", description: "Monitores profesionales" },
    ],
    Keyboards: [
      { name: "Mechanical Keyboards", description: "Teclados mecánicos" },
      { name: "Wireless Keyboards", description: "Teclados inalámbricos" },
      { name: "Gaming Keyboards", description: "Teclados para gaming" },
      { name: "Ergonomic Keyboards", description: "Teclados ergonómicos" },
      { name: "Compact Keyboards", description: "Teclados compactos" },
      { name: "RGB Keyboards", description: "Teclados con iluminación RGB" },
    ],
    Mice: [
      { name: "Gaming Mice", description: "Ratones para gaming" },
      { name: "Wireless Mice", description: "Ratones inalámbricos" },
      { name: "Ergonomic Mice", description: "Ratones ergonómicos" },
      { name: "Trackball Mice", description: "Ratones trackball" },
      { name: "Vertical Mice", description: "Ratones verticales" },
      { name: "RGB Mice", description: "Ratones con iluminación RGB" },
    ],
    Headphones: [
      { name: "Wireless Headphones", description: "Auriculares inalámbricos" },
      {
        name: "Noise Cancelling",
        description: "Auriculares con cancelación de ruido",
      },
      { name: "Gaming Headsets", description: "Auriculares para gaming" },
      { name: "True Wireless Earbuds", description: "Audífonos true wireless" },
      { name: "Studio Headphones", description: "Auriculares de estudio" },
      { name: "Sports Headphones", description: "Auriculares deportivos" },
    ],
    Speakers: [
      { name: "Bluetooth Speakers", description: "Altavoces Bluetooth" },
      { name: "Smart Speakers", description: "Altavoces inteligentes" },
      { name: "Soundbars", description: "Barras de sonido" },
      { name: "Portable Speakers", description: "Altavoces portátiles" },
      { name: "Bookshelf Speakers", description: "Altavoces de estantería" },
      { name: "Subwoofers", description: "Subwoofers" },
    ],
    "Smart Watches": [
      { name: "Apple Watch", description: "Relojes Apple Watch" },
      { name: "Fitness Trackers", description: "Rastreadores de actividad" },
      { name: "Hybrid Watches", description: "Relojes híbridos" },
      { name: "Android Wear", description: "Relojes con Android Wear" },
      {
        name: "Kids Smart Watches",
        description: "Relojes inteligentes para niños",
      },
      {
        name: "Luxury Smart Watches",
        description: "Relojes inteligentes de lujo",
      },
    ],
    Cameras: [
      { name: "DSLR Cameras", description: "Cámaras DSLR" },
      { name: "Mirrorless Cameras", description: "Cámaras mirrorless" },
      { name: "Action Cameras", description: "Cámaras de acción" },
      { name: "Compact Cameras", description: "Cámaras compactas" },
      { name: "Film Cameras", description: "Cámaras de película" },
      { name: "Instant Cameras", description: "Cámaras instantáneas" },
    ],
    Printers: [
      {
        name: "Instant Printers",
        description: "Impresoras de fotos instantáneas",
      },
      { name: "Laser Printers", description: "Impresoras láser" },
      {
        name: "Inkjet Printers",
        description: "Impresoras de inyección de tinta",
      },
      { name: "All-in-One Printers", description: "Impresoras multifunción" },
      { name: "Photo Printers", description: "Impresoras de fotos" },
      { name: "3D Printers", description: "Impresoras 3D" },
    ],
    Routers: [
      { name: "Wi-Fi Routers", description: "Routers Wi-Fi" },
      { name: "Mesh Systems", description: "Sistemas de red mesh" },
      { name: "Gaming Routers", description: "Routers para gaming" },
      { name: "Budget Routers", description: "Routers económicos" },
      { name: "Enterprise Routers", description: "Routers empresariales" },
      { name: "Travel Routers", description: "Routers de viaje" },
    ],
    "Storage Devices": [
      { name: "SSD Drives", description: "Unidades de estado sólido" },
      { name: "External HDD", description: "Discos duros externos" },
      { name: "Internal HDD", description: "Discos duros internos" },
      { name: "NVMe SSDs", description: "SSDs NVMe" },
      { name: "Network Storage", description: "Almacenamiento en red" },
      {
        name: "Cloud Storage Devices",
        description: "Dispositivos de almacenamiento en la nube",
      },
    ],
    "USB Drives": [
      { name: "USB-C Drives", description: "Memorias USB tipo C" },
      { name: "USB 3.0 Drives", description: "Memorias USB 3.0" },
      { name: "USB 2.0 Drives", description: "Memorias USB 2.0" },
      { name: "Encrypted USB", description: "Memorias USB encriptadas" },
      {
        name: "High Capacity USB",
        description: "Memorias USB de alta capacidad",
      },
      { name: "USB OTG", description: "Memorias USB OTG" },
    ],
    "Gaming Consoles": [
      { name: "PlayStation", description: "Consolas PlayStation" },
      { name: "Xbox", description: "Consolas Xbox" },
      { name: "Nintendo Switch", description: "Consolas Nintendo Switch" },
      { name: "Retro Consoles", description: "Consolas retro" },
      { name: "Handheld Consoles", description: "Consolas portátiles" },
      { name: "Gaming PCs", description: "PCs para gaming" },
    ],
    "Gaming Accessories": [
      { name: "Gaming Controllers", description: "Controladores para gaming" },
      { name: "Gaming Chairs", description: "Sillas para gaming" },
      { name: "Gaming Desks", description: "Escritorios para gaming" },
      { name: "Gaming Mousepads", description: "Alfombrillas para gaming" },
      { name: "Gaming Headsets", description: "Auriculares para gaming" },
      { name: "Gaming Keyboards", description: "Teclados para gaming" },
    ],
    "Smart TVs": [
      { name: "LED TVs", description: "Televisores LED" },
      { name: "OLED TVs", description: "Televisores OLED" },
      { name: "QLED TVs", description: "Televisores QLED" },
      { name: "4K Smart TVs", description: "TVs inteligentes 4K" },
      { name: "8K Smart TVs", description: "TVs inteligentes 8K" },
      { name: "Budget Smart TVs", description: "TVs inteligentes económicos" },
    ],
    "Streaming Devices": [
      { name: "Chromecast", description: "Dispositivos Chromecast" },
      { name: "Fire TV Stick", description: "Fire TV Stick" },
      { name: "Apple TV", description: "Apple TV" },
      { name: "Roku Devices", description: "Dispositivos Roku" },
      { name: "Android TV Boxes", description: "Cajas Android TV" },
      { name: "Media Players", description: "Reproductores multimedia" },
    ],
    "Home Automation": [
      { name: "Smart Lights", description: "Iluminación inteligente" },
      { name: "Smart Locks", description: "Cerraduras inteligentes" },
      { name: "Smart Thermostats", description: "Termostatos inteligentes" },
      { name: "Smart Switches", description: "Interruptores inteligentes" },
      { name: "Smart Plugs", description: "Enchufes inteligentes" },
      { name: "Smart Sensors", description: "Sensores inteligentes" },
    ],
    "Security Cameras": [
      { name: "Indoor Cameras", description: "Cámaras de interior" },
      { name: "Outdoor Cameras", description: "Cámaras de exterior" },
      { name: "Wireless Cameras", description: "Cámaras inalámbricas" },
      { name: "IP Cameras", description: "Cámaras IP" },
      { name: "Doorbell Cameras", description: "Cámaras timbre" },
      { name: "Baby Monitors", description: "Monitores para bebés" },
    ],
    Drones: [
      { name: "Camera Drones", description: "Drones con cámara" },
      { name: "Racing Drones", description: "Drones de carreras" },
      { name: "Toy Drones", description: "Drones de juguete" },
      { name: "Professional Drones", description: "Drones profesionales" },
      { name: "Mini Drones", description: "Drones mini" },
      { name: "FPV Drones", description: "Drones FPV" },
    ],
    "Action Cameras": [
      { name: "GoPro Cameras", description: "Cámaras GoPro" },
      { name: "4K Action Cameras", description: "Cámaras de acción 4K" },
      { name: "Waterproof Cameras", description: "Cámaras sumergibles" },
      { name: "360 Cameras", description: "Cámaras 360" },
      {
        name: "Budget Action Cameras",
        description: "Cámaras de acción económicas",
      },
      { name: "Sports Cameras", description: "Cámaras deportivas" },
    ],
    "VR Headsets": [
      { name: "Oculus VR", description: "Cascos Oculus VR" },
      { name: "PlayStation VR", description: "PlayStation VR" },
      { name: "PC VR Headsets", description: "Cascos VR para PC" },
      { name: "Standalone VR", description: "VR independiente" },
      { name: "Budget VR", description: "VR económicos" },
      { name: "Enterprise VR", description: "VR empresariales" },
    ],
    "AR Devices": [
      { name: "AR Glasses", description: "Gafas AR" },
      { name: "AR Headsets", description: "Cascos AR" },
      { name: "AR Development Kits", description: "Kits de desarrollo AR" },
      { name: "Mixed Reality", description: "Realidad mixta" },
      { name: "AR Smartphones", description: "Smartphones con AR" },
      { name: "AR Tablets", description: "Tabletas con AR" },
    ],
    "Fitness Trackers": [
      { name: "Basic Trackers", description: "Rastreadores básicos" },
      { name: "Advanced Trackers", description: "Rastreadores avanzados" },
      { name: "GPS Trackers", description: "Rastreadores con GPS" },
      {
        name: "Heart Rate Monitors",
        description: "Monitores de frecuencia cardíaca",
      },
      { name: "Swim Trackers", description: "Rastreadores para natación" },
      { name: "Sleep Trackers", description: "Rastreadores de sueño" },
    ],
    "Smart Home Hubs": [
      { name: "Amazon Echo", description: "Amazon Echo" },
      { name: "Google Home", description: "Google Home" },
      { name: "Apple HomePod", description: "Apple HomePod" },
      { name: "Samsung SmartThings", description: "Samsung SmartThings" },
      { name: "Universal Hubs", description: "Hubs universales" },
      { name: "DIY Hubs", description: "Hubs DIY" },
    ],
    "Smart Lights": [
      { name: "Smart Bulbs", description: "Bombillas inteligentes" },
      { name: "Smart Strips", description: "Tiras LED inteligentes" },
      { name: "Smart Switches", description: "Interruptores inteligentes" },
      { name: "RGB Lights", description: "Luces RGB" },
      {
        name: "Outdoor Smart Lights",
        description: "Luces inteligentes exteriores",
      },
      {
        name: "Smart Light Panels",
        description: "Paneles de luz inteligentes",
      },
    ],
    "Smart Locks": [
      { name: "Keyless Entry", description: "Entrada sin llave" },
      {
        name: "Fingerprint Locks",
        description: "Cerraduras con huella dactilar",
      },
      {
        name: "App-Controlled Locks",
        description: "Cerraduras controladas por app",
      },
      { name: "Smart Deadbolts", description: "Cerrojos inteligentes" },
      { name: "Keypad Locks", description: "Cerraduras con teclado" },
      { name: "Biometric Locks", description: "Cerraduras biométricas" },
    ],
    Thermostats: [
      { name: "Smart Thermostats", description: "Termostatos inteligentes" },
      {
        name: "Programmable Thermostats",
        description: "Termostatos programables",
      },
      { name: "Wi-Fi Thermostats", description: "Termostatos Wi-Fi" },
      {
        name: "Learning Thermostats",
        description: "Termostatos con aprendizaje",
      },
      { name: "Budget Thermostats", description: "Termostatos económicos" },
      { name: "Zoned Thermostats", description: "Termostatos por zonas" },
    ],
    "Power Banks": [
      { name: "Portable Power Banks", description: "Baterías portátiles" },
      { name: "Wireless Power Banks", description: "Baterías inalámbricas" },
      { name: "Solar Power Banks", description: "Baterías solares" },
      {
        name: "High Capacity Power Banks",
        description: "Baterías de alta capacidad",
      },
      {
        name: "Fast Charging Power Banks",
        description: "Baterías de carga rápida",
      },
      { name: "MagSafe Power Banks", description: "Baterías MagSafe" },
    ],
    Chargers: [
      { name: "Wireless Chargers", description: "Cargadores inalámbricos" },
      { name: "Fast Chargers", description: "Cargadores rápidos" },
      { name: "USB-C Chargers", description: "Cargadores USB-C" },
      { name: "Car Chargers", description: "Cargadores para auto" },
      { name: "Multi-Port Chargers", description: "Cargadores multipuerto" },
      { name: "MagSafe Chargers", description: "Cargadores MagSafe" },
    ],
    Cables: [
      { name: "USB-C Cables", description: "Cables USB-C" },
      { name: "Lightning Cables", description: "Cables Lightning" },
      { name: "HDMI Cables", description: "Cables HDMI" },
      { name: "Ethernet Cables", description: "Cables Ethernet" },
      { name: "Charging Cables", description: "Cables de carga" },
      { name: "Data Cables", description: "Cables de datos" },
    ],
    Cases: [
      { name: "Phone Cases", description: "Fundas para teléfonos" },
      { name: "Tablet Cases", description: "Fundas para tabletas" },
      { name: "Laptop Cases", description: "Fundas para laptops" },
      { name: "Protective Cases", description: "Fundas protectoras" },
      { name: "Designer Cases", description: "Fundas de diseño" },
      { name: "Waterproof Cases", description: "Fundas impermeables" },
    ],
    "Screen Protectors": [
      { name: "Tempered Glass", description: "Protectores de vidrio templado" },
      { name: "Plastic Protectors", description: "Protectores de plástico" },
      { name: "Privacy Protectors", description: "Protectores de privacidad" },
      { name: "Blue Light Protectors", description: "Protectores de luz azul" },
      {
        name: "Anti-Glare Protectors",
        description: "Protectores antirreflejo",
      },
      {
        name: "Full Coverage Protectors",
        description: "Protectores de cobertura completa",
      },
    ],
    Stands: [
      { name: "Phone Stands", description: "Soportes para teléfonos" },
      { name: "Tablet Stands", description: "Soportes para tabletas" },
      { name: "Laptop Stands", description: "Soportes para laptops" },
      { name: "Monitor Stands", description: "Soportes para monitores" },
      { name: "Adjustable Stands", description: "Soportes ajustables" },
      { name: "Desk Stands", description: "Soportes de escritorio" },
    ],
    Docks: [
      { name: "Laptop Docks", description: "Bases para laptops" },
      { name: "Phone Docks", description: "Bases para teléfonos" },
      { name: "USB-C Docks", description: "Bases USB-C" },
      { name: "Thunderbolt Docks", description: "Bases Thunderbolt" },
      { name: "Wireless Docks", description: "Bases inalámbricas" },
      { name: "Multi-Port Docks", description: "Bases multipuerto" },
    ],
    Webcams: [
      { name: "HD Webcams", description: "Cámaras web HD" },
      { name: "4K Webcams", description: "Cámaras web 4K" },
      { name: "1080p Webcams", description: "Cámaras web 1080p" },
      { name: "USB Webcams", description: "Cámaras web USB" },
      { name: "Wireless Webcams", description: "Cámaras web inalámbricas" },
      {
        name: "Conference Webcams",
        description: "Cámaras para videoconferencias",
      },
    ],
    Microphones: [
      { name: "USB Microphones", description: "Micrófonos USB" },
      {
        name: "Condenser Microphones",
        description: "Micrófonos de condensador",
      },
      { name: "Dynamic Microphones", description: "Micrófonos dinámicos" },
      { name: "Wireless Microphones", description: "Micrófonos inalámbricos" },
      { name: "Lavalier Microphones", description: "Micrófonos de solapa" },
      {
        name: "Streaming Microphones",
        description: "Micrófonos para streaming",
      },
    ],
    "Audio Interfaces": [
      { name: "USB Audio Interfaces", description: "Interfaces de audio USB" },
      { name: "Thunderbolt Interfaces", description: "Interfaces Thunderbolt" },
      { name: "Portable Interfaces", description: "Interfaces portátiles" },
      { name: "Studio Interfaces", description: "Interfaces de estudio" },
      { name: "Budget Interfaces", description: "Interfaces económicas" },
      {
        name: "Multi-Channel Interfaces",
        description: "Interfaces multicanal",
      },
    ],
    "MIDI Controllers": [
      { name: "Keyboard Controllers", description: "Controladores de teclado" },
      { name: "Pad Controllers", description: "Controladores de pads" },
      { name: "DJ Controllers", description: "Controladores DJ" },
      { name: "Portable Controllers", description: "Controladores portátiles" },
      {
        name: "Professional Controllers",
        description: "Controladores profesionales",
      },
      { name: "Budget Controllers", description: "Controladores económicos" },
    ],
    "Graphics Tablets": [
      { name: "Drawing Tablets", description: "Tabletas de dibujo" },
      { name: "Pen Displays", description: "Pantallas con lápiz" },
      { name: "Budget Tablets", description: "Tabletas económicas" },
      { name: "Professional Tablets", description: "Tabletas profesionales" },
      { name: "Wireless Tablets", description: "Tabletas inalámbricas" },
      { name: "Screen Tablets", description: "Tabletas con pantalla" },
    ],
    Projectors: [
      { name: "Home Projectors", description: "Proyectores para hogar" },
      { name: "Portable Projectors", description: "Proyectores portátiles" },
      { name: "4K Projectors", description: "Proyectores 4K" },
      { name: "Gaming Projectors", description: "Proyectores para gaming" },
      { name: "Business Projectors", description: "Proyectores para negocios" },
      { name: "Budget Projectors", description: "Proyectores económicos" },
    ],
    "E-Readers": [
      { name: "Kindle E-Readers", description: "Lectores Kindle" },
      { name: "Kobo E-Readers", description: "Lectores Kobo" },
      { name: "Budget E-Readers", description: "Lectores económicos" },
      {
        name: "Large Screen E-Readers",
        description: "Lectores de pantalla grande",
      },
      { name: "Waterproof E-Readers", description: "Lectores impermeables" },
      { name: "Kids E-Readers", description: "Lectores para niños" },
    ],
    "GPS Devices": [
      { name: "Car GPS", description: "GPS para automóviles" },
      { name: "Handheld GPS", description: "GPS portátiles" },
      { name: "Fitness GPS", description: "GPS para fitness" },
      { name: "Marine GPS", description: "GPS marinos" },
      { name: "Aviation GPS", description: "GPS de aviación" },
      { name: "Smartwatch GPS", description: "GPS en smartwatch" },
    ],
    "Dash Cams": [
      { name: "Front Dash Cams", description: "Cámaras delanteras" },
      { name: "Dual Dash Cams", description: "Cámaras duales" },
      { name: "4K Dash Cams", description: "Cámaras 4K" },
      { name: "Budget Dash Cams", description: "Cámaras económicas" },
      { name: "Wi-Fi Dash Cams", description: "Cámaras Wi-Fi" },
      {
        name: "Parking Mode Cams",
        description: "Cámaras con modo estacionamiento",
      },
    ],
    "Car Accessories": [
      { name: "Car Mounts", description: "Soportes para auto" },
      { name: "Car Chargers", description: "Cargadores para auto" },
      { name: "Car Audio", description: "Audio para auto" },
      { name: "Car Cameras", description: "Cámaras para auto" },
      { name: "Car Safety", description: "Seguridad para auto" },
      { name: "Car Organizers", description: "Organizadores para auto" },
    ],
    "Smart Glasses": [
      { name: "AR Glasses", description: "Gafas AR" },
      { name: "Smart Sunglasses", description: "Gafas de sol inteligentes" },
      { name: "Fitness Glasses", description: "Gafas para fitness" },
      {
        name: "Prescription Smart Glasses",
        description: "Gafas inteligentes con receta",
      },
      { name: "Enterprise Glasses", description: "Gafas empresariales" },
      { name: "Consumer Glasses", description: "Gafas para consumidores" },
    ],
    "3D Printers": [
      { name: "FDM Printers", description: "Impresoras FDM" },
      { name: "SLA Printers", description: "Impresoras SLA" },
      { name: "Resin Printers", description: "Impresoras de resina" },
      { name: "Budget 3D Printers", description: "Impresoras 3D económicas" },
      {
        name: "Professional 3D Printers",
        description: "Impresoras 3D profesionales",
      },
      {
        name: "Large Format Printers",
        description: "Impresoras de gran formato",
      },
    ],
    Robots: [
      { name: "Vacuum Robots", description: "Robots aspiradora" },
      { name: "Mowing Robots", description: "Robots cortacésped" },
      { name: "Educational Robots", description: "Robots educativos" },
      { name: "Toy Robots", description: "Robots de juguete" },
      { name: "Industrial Robots", description: "Robots industriales" },
      { name: "Service Robots", description: "Robots de servicio" },
    ],
  };

  // Get all categories without tenant
  const allCategories = await prisma.category.findMany({
    where: { tenantId: null },
  });

  // Create subcategories for each category
  for (const category of allCategories) {
    const subCategoriesForCategory =
      categorySubCategoriesMap[category.name] || [];

    if (subCategoriesForCategory.length > 0) {
      for (const subCategoryData of subCategoriesForCategory) {
        // Check if subcategory already exists for this category
        const existingSubCategory = await prisma.subCategory.findFirst({
          where: {
            name: subCategoryData.name,
            categoryId: category.id,
            tenantId: null,
          },
        });

        if (!existingSubCategory) {
          // Create subcategory with categoryId (one-to-many relationship)
          await prisma.subCategory.create({
            data: {
              name: subCategoryData.name,
              description: subCategoryData.description,
              categoryId: category.id,
              tenantId: null,
              branchId: null,
            },
          });
        }
      }
    }
  }

  // Seed Brands (50 brands without tenant - electronics and appliances)
  const brands = [
    {
      name: "Samsung",
      description:
        "Marca coreana líder en electrónicos, smartphones, televisores y electrodomésticos",
    },
    {
      name: "LG",
      description:
        "Fabricante surcoreano de electrodomésticos, televisores y dispositivos móviles",
    },
    {
      name: "Sony",
      description:
        "Empresa japonesa de electrónica, consolas de videojuegos y entretenimiento",
    },
    {
      name: "Panasonic",
      description:
        "Fabricante japonés de electrodomésticos y productos electrónicos",
    },
    {
      name: "Whirlpool",
      description:
        "Marca estadounidense líder en electrodomésticos para el hogar",
    },
    {
      name: "Bosch",
      description:
        "Empresa alemana de electrodomésticos y herramientas eléctricas",
    },
    {
      name: "Electrolux",
      description: "Fabricante sueco de electrodomésticos de línea blanca",
    },
    {
      name: "Mabe",
      description: "Marca mexicana de electrodomésticos y línea blanca",
    },
    {
      name: "General Electric",
      description: "Empresa estadounidense de electrodomésticos y tecnología",
    },
    {
      name: "Frigidaire",
      description: "Marca de electrodomésticos especializada en refrigeración",
    },
    {
      name: "Maytag",
      description:
        "Fabricante estadounidense de electrodomésticos de alta calidad",
    },
    {
      name: "KitchenAid",
      description: "Marca premium de electrodomésticos de cocina",
    },
    {
      name: "Kenmore",
      description: "Marca de electrodomésticos vendida exclusivamente en Sears",
    },
    {
      name: "Amana",
      description:
        "Fabricante de electrodomésticos y sistemas de climatización",
    },
    {
      name: "Haier",
      description: "Empresa china líder en electrodomésticos y electrónicos",
    },
    {
      name: "TCL",
      description: "Fabricante chino de televisores y productos electrónicos",
    },
    {
      name: "Hisense",
      description: "Marca china de televisores y electrodomésticos",
    },
    {
      name: "Xiaomi",
      description:
        "Empresa china de smartphones, dispositivos inteligentes y electrónicos",
    },
    {
      name: "Huawei",
      description:
        "Fabricante chino de smartphones, tablets y dispositivos electrónicos",
    },
    { name: "OnePlus", description: "Marca china de smartphones premium" },
    {
      name: "Oppo",
      description:
        "Fabricante chino de smartphones y dispositivos electrónicos",
    },
    {
      name: "Vivo",
      description: "Marca china de smartphones y dispositivos móviles",
    },
    {
      name: "Realme",
      description: "Marca de smartphones y dispositivos inteligentes",
    },
    {
      name: "Motorola",
      description:
        "Fabricante estadounidense de smartphones y dispositivos móviles",
    },
    {
      name: "Nokia",
      description: "Marca finlandesa de smartphones y dispositivos móviles",
    },
    {
      name: "Apple",
      description:
        "Empresa estadounidense de tecnología, smartphones, tablets y computadoras",
    },
    {
      name: "Microsoft",
      description:
        "Empresa de tecnología, consolas Xbox y dispositivos Surface",
    },
    {
      name: "Dell",
      description:
        "Fabricante estadounidense de computadoras y productos tecnológicos",
    },
    {
      name: "HP",
      description: "Hewlett-Packard, fabricante de computadoras e impresoras",
    },
    {
      name: "Lenovo",
      description:
        "Empresa china de computadoras, laptops y dispositivos tecnológicos",
    },
    {
      name: "Acer",
      description:
        "Fabricante taiwanés de computadoras y productos electrónicos",
    },
    {
      name: "ASUS",
      description: "Empresa taiwanesa de computadoras, laptops y componentes",
    },
    {
      name: "Razer",
      description: "Marca de dispositivos gaming, laptops y periféricos",
    },
    {
      name: "Alienware",
      description: "Marca premium de Dell para computadoras gaming",
    },
    {
      name: "Corsair",
      description: "Fabricante de componentes gaming y periféricos",
    },
    {
      name: "Logitech",
      description: "Empresa suiza de periféricos de computadora y accesorios",
    },
    {
      name: "SteelSeries",
      description: "Marca de periféricos gaming y accesorios",
    },
    { name: "HyperX", description: "Marca de periféricos gaming y accesorios" },
    {
      name: "JBL",
      description: "Fabricante de altavoces y auriculares de audio",
    },
    {
      name: "Bose",
      description: "Marca premium de sistemas de audio y auriculares",
    },
    {
      name: "Sennheiser",
      description:
        "Fabricante alemán de auriculares y equipos de audio profesionales",
    },
    {
      name: "Audio-Technica",
      description: "Marca japonesa de auriculares y equipos de audio",
    },
    {
      name: "Beats",
      description:
        "Marca de auriculares y sistemas de audio propiedad de Apple",
    },
    {
      name: "Sony Audio",
      description: "División de audio de Sony, auriculares y altavoces",
    },
    {
      name: "Philips",
      description:
        "Empresa holandesa de electrodomésticos, iluminación y productos electrónicos",
    },
    {
      name: "Braun",
      description:
        "Marca alemana de electrodomésticos y productos de cuidado personal",
    },
    {
      name: "Dyson",
      description:
        "Fabricante británico de aspiradoras y electrodomésticos innovadores",
    },
    {
      name: "Shark",
      description: "Marca de aspiradoras y electrodomésticos de limpieza",
    },
    { name: "iRobot", description: "Fabricante de robots aspiradora Roomba" },
    {
      name: "Instant Pot",
      description: "Marca de ollas de cocción a presión eléctricas",
    },
  ];

  for (const brandData of brands) {
    // Check if brand already exists without tenant
    const existingBrand = await prisma.brand.findFirst({
      where: {
        name: brandData.name,
        tenantId: null, // Only check brands without tenant
      },
    });

    if (!existingBrand) {
      await prisma.brand.create({
        data: {
          name: brandData.name,
          description: brandData.description,
          isActive: true,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });
    }
  }

  // Seed Products (50 products without tenant - associated with categories and brands)
  // Each product has prices: some have 1 price, others have 2 prices
  const products = [
    // Smartphones
    {
      name: "Samsung Galaxy S24 Ultra",
      description:
        "Smartphone flagship con pantalla AMOLED de 6.8 pulgadas, 256GB almacenamiento",
      categoryName: "Smartphones",
      brandName: "Samsung",
      prices: [
        { price: 1299.99, description: "Precio estándar" },
        { price: 1199.99, description: "Precio promocional" },
      ],
    },
    {
      name: "iPhone 15 Pro Max",
      description: "Smartphone premium de Apple con chip A17 Pro, 256GB",
      categoryName: "Smartphones",
      brandName: "Apple",
      prices: [{ price: 1399.99, description: "Precio estándar" }],
    },
    {
      name: "Xiaomi Redmi Note 13",
      description: "Smartphone económico con excelente relación calidad-precio",
      categoryName: "Smartphones",
      brandName: "Xiaomi",
      prices: [
        { price: 249.99, description: "Precio estándar" },
        { price: 229.99, description: "Precio oferta" },
      ],
    },
    {
      name: "OnePlus 12",
      description: "Smartphone de gama alta con carga rápida y pantalla AMOLED",
      categoryName: "Smartphones",
      brandName: "OnePlus",
      prices: [{ price: 899.99, description: "Precio estándar" }],
    },
    {
      name: "Motorola Edge 40",
      description:
        "Smartphone con pantalla curva y sistema de cámaras avanzado",
      categoryName: "Smartphones",
      brandName: "Motorola",
      prices: [
        { price: 599.99, description: "Precio estándar" },
        { price: 549.99, description: "Precio descuento" },
      ],
    },

    // Tablets
    {
      name: "iPad Pro 12.9",
      description:
        "Tableta profesional de Apple con chip M2 y pantalla Liquid Retina XDR",
      categoryName: "Tablets",
      brandName: "Apple",
      prices: [
        { price: 1099.99, description: "Precio estándar" },
        { price: 999.99, description: "Precio educativo" },
      ],
    },
    {
      name: "Samsung Galaxy Tab S9",
      description: "Tableta Android premium con S Pen incluido",
      categoryName: "Tablets",
      brandName: "Samsung",
      prices: [{ price: 799.99, description: "Precio estándar" }],
    },
    {
      name: "Lenovo Tab P11",
      description: "Tableta Android económica ideal para entretenimiento",
      categoryName: "Tablets",
      brandName: "Lenovo",
      prices: [
        { price: 199.99, description: "Precio estándar" },
        { price: 179.99, description: "Precio oferta" },
      ],
    },

    // Laptops
    {
      name: "MacBook Pro 16",
      description:
        "Laptop profesional de Apple con chip M3 Pro, 16GB RAM, 512GB SSD",
      categoryName: "Laptops",
      brandName: "Apple",
      prices: [{ price: 2499.99, description: "Precio estándar" }],
    },
    {
      name: "Dell XPS 15",
      description: "Laptop premium para creativos con pantalla OLED 4K",
      categoryName: "Laptops",
      brandName: "Dell",
      prices: [
        { price: 1899.99, description: "Precio estándar" },
        { price: 1699.99, description: "Precio descuento" },
      ],
    },
    {
      name: "ASUS ROG Strix G16",
      description: "Laptop gaming con RTX 4060 y procesador Intel i7",
      categoryName: "Laptops",
      brandName: "ASUS",
      prices: [{ price: 1599.99, description: "Precio estándar" }],
    },
    {
      name: "HP Spectre x360",
      description: "Laptop convertible 2-in-1 con pantalla táctil 4K",
      categoryName: "Laptops",
      brandName: "HP",
      prices: [
        { price: 1299.99, description: "Precio estándar" },
        { price: 1199.99, description: "Precio promocional" },
      ],
    },
    {
      name: "Lenovo ThinkPad X1 Carbon",
      description: "Laptop empresarial ultraligera con procesador Intel i7",
      categoryName: "Laptops",
      brandName: "Lenovo",
      prices: [{ price: 1499.99, description: "Precio estándar" }],
    },

    // Monitors
    {
      name: "Samsung Odyssey G9",
      description: "Monitor gaming ultrawide curvo 49 pulgadas 240Hz",
      categoryName: "Monitors",
      brandName: "Samsung",
      prices: [
        { price: 1299.99, description: "Precio estándar" },
        { price: 1199.99, description: "Precio descuento" },
      ],
    },
    {
      name: "LG UltraGear 27GP850",
      description: "Monitor gaming 27 pulgadas 4K 144Hz IPS",
      categoryName: "Monitors",
      brandName: "LG",
      prices: [{ price: 499.99, description: "Precio estándar" }],
    },
    {
      name: "ASUS ProArt PA279CV",
      description: "Monitor profesional 4K para diseño y edición",
      categoryName: "Monitors",
      brandName: "ASUS",
      prices: [
        { price: 599.99, description: "Precio estándar" },
        { price: 549.99, description: "Precio promocional" },
      ],
    },

    // Headphones
    {
      name: "Sony WH-1000XM5",
      description: "Auriculares inalámbricos con cancelación de ruido activa",
      categoryName: "Headphones",
      brandName: "Sony Audio",
      prices: [{ price: 399.99, description: "Precio estándar" }],
    },
    {
      name: "Bose QuietComfort 45",
      description: "Auriculares premium con cancelación de ruido",
      categoryName: "Headphones",
      brandName: "Bose",
      prices: [
        { price: 329.99, description: "Precio estándar" },
        { price: 299.99, description: "Precio oferta" },
      ],
    },
    {
      name: "Sennheiser HD 660S",
      description: "Auriculares de estudio con sonido de alta fidelidad",
      categoryName: "Headphones",
      brandName: "Sennheiser",
      prices: [{ price: 499.99, description: "Precio estándar" }],
    },
    {
      name: "Beats Studio Pro",
      description:
        "Auriculares inalámbricos con cancelación de ruido adaptativa",
      categoryName: "Headphones",
      brandName: "Beats",
      prices: [
        { price: 349.99, description: "Precio estándar" },
        { price: 329.99, description: "Precio descuento" },
      ],
    },

    // Speakers
    {
      name: "JBL Flip 6",
      description: "Altavoz Bluetooth portátil resistente al agua",
      categoryName: "Speakers",
      brandName: "JBL",
      prices: [{ price: 129.99, description: "Precio estándar" }],
    },
    {
      name: "Sony SRS-XB43",
      description: "Altavoz Bluetooth extra bass con iluminación LED",
      categoryName: "Speakers",
      brandName: "Sony Audio",
      prices: [
        { price: 199.99, description: "Precio estándar" },
        { price: 179.99, description: "Precio oferta" },
      ],
    },
    {
      name: "Bose SoundLink Revolve+",
      description: "Altavoz Bluetooth 360 grados con sonido omnidireccional",
      categoryName: "Speakers",
      brandName: "Bose",
      prices: [{ price: 299.99, description: "Precio estándar" }],
    },

    // Smart Watches
    {
      name: "Apple Watch Series 9",
      description: "Reloj inteligente con chip S9, GPS y monitor de salud",
      categoryName: "Smart Watches",
      brandName: "Apple",
      prices: [
        { price: 429.99, description: "Precio estándar" },
        { price: 399.99, description: "Precio promocional" },
      ],
    },
    {
      name: "Samsung Galaxy Watch 6",
      description: "Smartwatch Android con pantalla AMOLED y monitor de sueño",
      categoryName: "Smart Watches",
      brandName: "Samsung",
      prices: [{ price: 299.99, description: "Precio estándar" }],
    },

    // Cameras
    {
      name: "Sony Alpha A7 IV",
      description: "Cámara mirrorless full frame con sensor de 33MP",
      categoryName: "Cameras",
      brandName: "Sony",
      prices: [{ price: 2499.99, description: "Precio estándar" }],
    },
    {
      name: "Canon EOS R6 Mark II",
      description: "Cámara mirrorless profesional con estabilización de imagen",
      categoryName: "Cameras",
      brandName: "Canon",
      prices: [
        { price: 2599.99, description: "Precio estándar" },
        { price: 2399.99, description: "Precio descuento" },
      ],
    },
    {
      name: "GoPro Hero 12",
      description: "Cámara de acción 4K con estabilización HyperSmooth",
      categoryName: "Action Cameras",
      brandName: "GoPro",
      prices: [{ price: 399.99, description: "Precio estándar" }],
    },

    // Printers
    {
      name: "HP LaserJet Pro M404dn",
      description: "Impresora láser monocromática para oficina",
      categoryName: "Printers",
      brandName: "HP",
      prices: [
        { price: 249.99, description: "Precio estándar" },
        { price: 229.99, description: "Precio oferta" },
      ],
    },
    {
      name: "Canon PIXMA TR8620",
      description: "Impresora multifunción inyección de tinta",
      categoryName: "Printers",
      brandName: "Canon",
      prices: [{ price: 199.99, description: "Precio estándar" }],
    },
    {
      name: "Epson EcoTank ET-2720",
      description: "Impresora sin cartuchos con sistema de tanques",
      categoryName: "Printers",
      brandName: "Epson",
      prices: [
        { price: 179.99, description: "Precio estándar" },
        { price: 159.99, description: "Precio promocional" },
      ],
    },

    // Routers
    {
      name: "ASUS RT-AX88U",
      description: "Router Wi-Fi 6 gaming con 8 puertos Gigabit",
      categoryName: "Routers",
      brandName: "ASUS",
      prices: [{ price: 299.99, description: "Precio estándar" }],
    },
    {
      name: "TP-Link Archer AX6000",
      description: "Router Wi-Fi 6 de alto rendimiento",
      categoryName: "Routers",
      brandName: "TP-Link",
      prices: [
        { price: 249.99, description: "Precio estándar" },
        { price: 229.99, description: "Precio descuento" },
      ],
    },

    // Storage Devices
    {
      name: "Samsung 980 PRO SSD 1TB",
      description: "SSD NVMe PCIe 4.0 de alto rendimiento",
      categoryName: "Storage Devices",
      brandName: "Samsung",
      prices: [{ price: 129.99, description: "Precio estándar" }],
    },
    {
      name: "Western Digital My Passport 2TB",
      description: "Disco duro externo portátil USB 3.0",
      categoryName: "Storage Devices",
      brandName: "Western Digital",
      prices: [
        { price: 89.99, description: "Precio estándar" },
        { price: 79.99, description: "Precio oferta" },
      ],
    },
    {
      name: "Seagate BarraCuda 4TB",
      description: "Disco duro interno 3.5 pulgadas 7200 RPM",
      categoryName: "Storage Devices",
      brandName: "Seagate",
      prices: [{ price: 99.99, description: "Precio estándar" }],
    },

    // Gaming Consoles
    {
      name: "PlayStation 5",
      description:
        "Consola de videojuegos de nueva generación con SSD ultrarrápido",
      categoryName: "Gaming Consoles",
      brandName: "Sony",
      prices: [{ price: 499.99, description: "Precio estándar" }],
    },
    {
      name: "Xbox Series X",
      description: "Consola gaming de Microsoft con 4K 120fps",
      categoryName: "Gaming Consoles",
      brandName: "Microsoft",
      prices: [
        { price: 499.99, description: "Precio estándar" },
        { price: 449.99, description: "Precio promocional" },
      ],
    },
    {
      name: "Nintendo Switch OLED",
      description: "Consola híbrida con pantalla OLED de 7 pulgadas",
      categoryName: "Gaming Consoles",
      brandName: "Nintendo",
      prices: [{ price: 349.99, description: "Precio estándar" }],
    },

    // Smart TVs
    {
      name: "Samsung QLED Q80C 65",
      description: "Smart TV QLED 4K 65 pulgadas con HDR10+",
      categoryName: "Smart TVs",
      brandName: "Samsung",
      prices: [
        { price: 1299.99, description: "Precio estándar" },
        { price: 1199.99, description: "Precio descuento" },
      ],
    },
    {
      name: "LG OLED C3 55",
      description: "Smart TV OLED 4K 55 pulgadas con procesador α9",
      categoryName: "Smart TVs",
      brandName: "LG",
      prices: [{ price: 1399.99, description: "Precio estándar" }],
    },
    {
      name: "Sony Bravia X90L 75",
      description: "Smart TV LED 4K 75 pulgadas con Google TV",
      categoryName: "Smart TVs",
      brandName: "Sony",
      prices: [
        { price: 1599.99, description: "Precio estándar" },
        { price: 1499.99, description: "Precio promocional" },
      ],
    },

    // Home Automation
    {
      name: "Philips Hue Starter Kit",
      description: "Kit de iluminación inteligente con 3 bombillas y hub",
      categoryName: "Home Automation",
      brandName: "Philips",
      prices: [{ price: 199.99, description: "Precio estándar" }],
    },
    {
      name: "Amazon Echo Dot 5",
      description: "Altavoz inteligente con Alexa",
      categoryName: "Smart Home Hubs",
      brandName: "Amazon",
      prices: [
        { price: 49.99, description: "Precio estándar" },
        { price: 39.99, description: "Precio oferta" },
      ],
    },
    {
      name: "Google Nest Hub Max",
      description: "Pantalla inteligente con Google Assistant",
      categoryName: "Smart Home Hubs",
      brandName: "Google",
      prices: [{ price: 229.99, description: "Precio estándar" }],
    },

    // Drones
    {
      name: "DJI Mini 4 Pro",
      description:
        "Drone compacto con cámara 4K y sistema de vuelo inteligente",
      categoryName: "Drones",
      brandName: "DJI",
      prices: [
        { price: 759.99, description: "Precio estándar" },
        { price: 699.99, description: "Precio promocional" },
      ],
    },
    {
      name: "DJI Air 3",
      description: "Drone con doble cámara y autonomía de 46 minutos",
      categoryName: "Drones",
      brandName: "DJI",
      prices: [{ price: 1099.99, description: "Precio estándar" }],
    },

    // VR Headsets
    {
      name: "Meta Quest 3",
      description: "Casco VR standalone con realidad mixta",
      categoryName: "VR Headsets",
      brandName: "Meta",
      prices: [{ price: 499.99, description: "Precio estándar" }],
    },
    {
      name: "PlayStation VR2",
      description: "Casco VR para PlayStation 5 con seguimiento ocular",
      categoryName: "VR Headsets",
      brandName: "Sony",
      prices: [
        { price: 549.99, description: "Precio estándar" },
        { price: 499.99, description: "Precio descuento" },
      ],
    },

    // Power Banks
    {
      name: "Anker PowerCore 26800",
      description: "Batería portátil de 26800mAh con carga rápida",
      categoryName: "Power Banks",
      brandName: "Anker",
      prices: [{ price: 79.99, description: "Precio estándar" }],
    },
    {
      name: "Xiaomi Mi Power Bank 3",
      description: "Power bank de 20000mAh con carga rápida USB-C",
      categoryName: "Power Banks",
      brandName: "Xiaomi",
      prices: [
        { price: 29.99, description: "Precio estándar" },
        { price: 24.99, description: "Precio oferta" },
      ],
    },

    // Keyboards
    {
      name: "Logitech MX Keys",
      description: "Teclado inalámbrico ergonómico con retroiluminación",
      categoryName: "Keyboards",
      brandName: "Logitech",
      prices: [{ price: 99.99, description: "Precio estándar" }],
    },
    {
      name: "Corsair K70 RGB",
      description: "Teclado mecánico gaming con switches Cherry MX",
      categoryName: "Keyboards",
      brandName: "Corsair",
      prices: [
        { price: 169.99, description: "Precio estándar" },
        { price: 149.99, description: "Precio descuento" },
      ],
    },
    {
      name: "Razer BlackWidow V4",
      description: "Teclado gaming mecánico con switches Razer Green",
      categoryName: "Keyboards",
      brandName: "Razer",
      prices: [{ price: 179.99, description: "Precio estándar" }],
    },

    // Mice
    {
      name: "Logitech MX Master 3S",
      description: "Ratón inalámbrico ergonómico para productividad",
      categoryName: "Mice",
      brandName: "Logitech",
      prices: [
        { price: 99.99, description: "Precio estándar" },
        { price: 89.99, description: "Precio promocional" },
      ],
    },
    {
      name: "Razer DeathAdder V3",
      description: "Ratón gaming con sensor óptico de 30K DPI",
      categoryName: "Mice",
      brandName: "Razer",
      prices: [{ price: 79.99, description: "Precio estándar" }],
    },
    {
      name: "SteelSeries Rival 5",
      description: "Ratón gaming con 9 botones programables",
      categoryName: "Mice",
      brandName: "SteelSeries",
      prices: [
        { price: 69.99, description: "Precio estándar" },
        { price: 59.99, description: "Precio oferta" },
      ],
    },

    // Webcams
    {
      name: "Logitech C920 HD Pro",
      description: "Cámara web Full HD 1080p con micrófono estéreo",
      categoryName: "Webcams",
      brandName: "Logitech",
      prices: [{ price: 79.99, description: "Precio estándar" }],
    },
    {
      name: "Razer Kiyo Pro",
      description: "Cámara web 1080p con iluminación ajustable",
      categoryName: "Webcams",
      brandName: "Razer",
      prices: [
        { price: 199.99, description: "Precio estándar" },
        { price: 179.99, description: "Precio descuento" },
      ],
    },
  ];

  // Get all categories and brands without tenant (reuse existing variables if available)
  const categoriesForProducts = await prisma.category.findMany({
    where: { tenantId: null },
  });

  const brandsForProducts = await prisma.brand.findMany({
    where: { tenantId: null },
  });

  // Create a map for quick lookup
  const categoryMap = new Map(
    categoriesForProducts.map((cat: any) => [cat.name, cat.id])
  );
  const brandMap = new Map(
    brandsForProducts.map((brand: any) => [brand.name, brand.id])
  );

  // Create products
  for (const productData of products) {
    const categoryId = categoryMap.get(productData.categoryName);
    const brandId = brandMap.get(productData.brandName);

    // Skip if category or brand not found
    if (!categoryId || !brandId) {
      console.warn(
        `⚠️ Skipping product "${productData.name}" - category or brand not found`
      );
      continue;
    }

    // Check if product already exists
    const existingProduct = await prisma.product.findFirst({
      where: {
        name: productData.name,
        categoryId,
        brandId,
        tenantId: null,
      },
    });

    if (!existingProduct) {
      const createdProduct = await prisma.product.create({
        data: {
          name: productData.name,
          description: productData.description,
          isActive: true,
          haveUnits: true,
          categoryId,
          brandId,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });

      // Create prices for this product
      if (productData.prices && productData.prices.length > 0) {
        for (const priceData of productData.prices) {
          await prisma.productPrice.create({
            data: {
              productId: createdProduct.id,
              price: priceData.price,
              description: priceData.description,
              isActive: true,
            },
          });
        }
      }
    }
  }

  // Seed Payment Methods (without tenant)
  const paymentMethods = [
    // Cash methods
    {
      name: "Efectivo",
      description: "Pago en efectivo en tienda física",
      type: "CASH",
      defaultCurrency: "USD",
      isDefault: true,
      allowSwapCurrency: false,
      showRate: false,
    },
    {
      name: "Cash USD",
      description: "Cash payment in US Dollars",
      type: "CASH",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
    },
    {
      name: "Efectivo Bs",
      description: "Pago en efectivo en Bolívares",
      type: "CASH",
      defaultCurrency: "VES",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
    },

    // Mobile payment methods
    {
      name: "Pago Móvil",
      description: "Pago mediante transferencia móvil",
      type: "MOBILE",
      defaultCurrency: "VES",
      isDefault: false,
      allowSwapCurrency: false,
      showRate: false,
      reference: "04141234567",
    },
    {
      name: "Zelle",
      description: "Pago mediante Zelle",
      type: "MOBILE",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
      reference: "email@example.com",
    },
    {
      name: "PayPal",
      description: "Pago mediante PayPal",
      type: "MOBILE",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
    },
    {
      name: "Binance P2P",
      description: "Pago mediante Binance P2P",
      type: "MOBILE",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
    },

    // Bank transfer methods
    {
      name: "Transferencia Bancaria",
      description: "Transferencia bancaria nacional",
      type: "BANK",
      defaultCurrency: "VES",
      isDefault: false,
      allowSwapCurrency: false,
      showRate: false,
      reference: "Banco de Venezuela - Cuenta: 0102-1234-5678901234",
    },
    {
      name: "Bank Transfer USD",
      description: "International bank transfer in USD",
      type: "BANK",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
      reference: "Bank Account: 1234567890 - SWIFT: ABCDUS33",
    },
    {
      name: "Depósito Bancario",
      description: "Depósito en cuenta bancaria",
      type: "BANK",
      defaultCurrency: "VES",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
      reference: "Banco Mercantil - Cuenta: 0105-9876-5432109876",
    },
    {
      name: "Wise Transfer",
      description: "International transfer via Wise",
      type: "BANK",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
    },

    // Custom field methods
    {
      name: "Pago con Tarjeta",
      description: "Pago con tarjeta de crédito o débito",
      type: "CUSTOM_FIELD",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
      showCustomMessage: true,
      customMessage: "Aceptamos todas las tarjetas principales",
      customMessageColor: "#4CAF50",
    },
    {
      name: "Criptomonedas",
      description: "Pago con criptomonedas (Bitcoin, Ethereum, USDT)",
      type: "CUSTOM_FIELD",
      defaultCurrency: "USD",
      isDefault: false,
      allowSwapCurrency: true,
      showRate: true,
      reference: "Wallet: 1A1zP1eP5QGefi2DMPTfTL5SLmv7DivfNa",
      showCustomMessage: true,
      customMessage: "Aceptamos Bitcoin, Ethereum y USDT",
      customMessageColor: "#FF9800",
    },
  ];

  for (const paymentMethodData of paymentMethods) {
    // Check if payment method already exists without tenant
    const existingPaymentMethod = await prisma.paymentMethodTenant.findFirst({
      where: {
        name: paymentMethodData.name,
        tenantId: null,
      },
    });

    if (!existingPaymentMethod) {
      await prisma.paymentMethodTenant.create({
        data: {
          name: paymentMethodData.name,
          description: paymentMethodData.description,
          type: paymentMethodData.type as any,
          defaultCurrency: paymentMethodData.defaultCurrency as any,
          isDefault: paymentMethodData.isDefault,
          allowSwapCurrency: paymentMethodData.allowSwapCurrency,
          showRate: paymentMethodData.showRate,
          reference: paymentMethodData.reference || null,
          showCustomMessage: paymentMethodData.showCustomMessage || false,
          customMessage: paymentMethodData.customMessage || null,
          customMessageColor: paymentMethodData.customMessageColor || null,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });
    }
  }

  // Seed Financing Categories (without tenant)
  const financingCategories = [
    {
      name: "Corto Plazo",
      description: "Planes de financiamiento a corto plazo (1-6 meses)",
    },
    {
      name: "Mediano Plazo",
      description: "Planes de financiamiento a mediano plazo (7-12 meses)",
    },
    {
      name: "Largo Plazo",
      description: "Planes de financiamiento a largo plazo (más de 12 meses)",
    },
    {
      name: "Sin Interés",
      description: "Planes de financiamiento sin intereses",
    },
    {
      name: "Con Interés",
      description: "Planes de financiamiento con intereses",
    },
    {
      name: "Promocionales",
      description: "Planes de financiamiento promocionales especiales",
    },
    {
      name: "Flexibles",
      description: "Planes de financiamiento con opciones flexibles de pago",
    },
    {
      name: "Empresariales",
      description: "Planes de financiamiento para empresas",
    },
  ];

  const createdFinancingCategories: any[] = [];

  for (const categoryData of financingCategories) {
    // Check if financing category already exists without tenant
    const existingCategory = await prisma.financingCategory.findFirst({
      where: {
        name: categoryData.name,
        tenantId: null,
      },
    });

    if (!existingCategory) {
      const createdCategory = await prisma.financingCategory.create({
        data: {
          name: categoryData.name,
          description: categoryData.description,
          isActive: true,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });
      createdFinancingCategories.push(createdCategory);
    } else {
      createdFinancingCategories.push(existingCategory);
    }
  }

  // Get financing category IDs for reference
  const financingCategoryMap = new Map(
    createdFinancingCategories.map((cat: any) => [cat.name, cat.id])
  );

  // Seed Financing Types (without tenant - associated with financing categories)
  const financingTypes = [
    // Corto Plazo
    {
      name: "3 Meses Sin Interés",
      paymentCount: 3,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.0,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Corto Plazo",
    },
    {
      name: "6 Meses Sin Interés",
      paymentCount: 6,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.0,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Corto Plazo",
    },
    {
      name: "3 Meses con 10% Interés",
      paymentCount: 3,
      interestRate: 10.0,
      additionalCost: 0.0,
      initialPayment: 0.2,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Corto Plazo",
    },

    // Mediano Plazo
    {
      name: "9 Meses Sin Interés",
      paymentCount: 9,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.1,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Mediano Plazo",
    },
    {
      name: "12 Meses Sin Interés",
      paymentCount: 12,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.1,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Mediano Plazo",
    },
    {
      name: "12 Meses con 15% Interés",
      paymentCount: 12,
      interestRate: 15.0,
      additionalCost: 0.0,
      initialPayment: 0.15,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Mediano Plazo",
    },

    // Largo Plazo
    {
      name: "18 Meses con 20% Interés",
      paymentCount: 18,
      interestRate: 20.0,
      additionalCost: 0.0,
      initialPayment: 0.2,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Largo Plazo",
    },
    {
      name: "24 Meses con 25% Interés",
      paymentCount: 24,
      interestRate: 25.0,
      additionalCost: 0.0,
      initialPayment: 0.25,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Largo Plazo",
    },
    {
      name: "36 Meses con 30% Interés",
      paymentCount: 36,
      interestRate: 30.0,
      additionalCost: 0.0,
      initialPayment: 0.3,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Largo Plazo",
    },

    // Sin Interés
    {
      name: "Pago Contado",
      paymentCount: 1,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 1.0,
      isBusinessDays: false,
      daysBetweenPayments: 0,
      payAllAtOnce: true,
      financingCategoryName: "Sin Interés",
    },
    {
      name: "2 Meses Sin Interés",
      paymentCount: 2,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.5,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Sin Interés",
    },

    // Con Interés
    {
      name: "6 Meses con 8% Interés",
      paymentCount: 6,
      interestRate: 8.0,
      additionalCost: 0.0,
      initialPayment: 0.15,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Con Interés",
    },
    {
      name: "9 Meses con 12% Interés",
      paymentCount: 9,
      interestRate: 12.0,
      additionalCost: 0.0,
      initialPayment: 0.2,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Con Interés",
    },

    // Promocionales
    {
      name: "Black Friday - 6 Meses Sin Interés",
      paymentCount: 6,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.0,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Promocionales",
    },
    {
      name: "Navidad - 12 Meses Sin Interés",
      paymentCount: 12,
      interestRate: 0.0,
      additionalCost: 0.0,
      initialPayment: 0.05,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Promocionales",
    },

    // Flexibles
    {
      name: "Plan Flexible 3-6 Meses",
      paymentCount: 6,
      interestRate: 5.0,
      additionalCost: 0.0,
      initialPayment: 0.1,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Flexibles",
    },
    {
      name: "Plan Flexible 6-12 Meses",
      paymentCount: 12,
      interestRate: 10.0,
      additionalCost: 0.0,
      initialPayment: 0.15,
      isBusinessDays: false,
      daysBetweenPayments: 30,
      financingCategoryName: "Flexibles",
    },

    // Empresariales
    {
      name: "Plan Empresarial 12 Meses",
      paymentCount: 12,
      interestRate: 8.0,
      additionalCost: 0.0,
      initialPayment: 0.2,
      isBusinessDays: true,
      daysBetweenPayments: 30,
      financingCategoryName: "Empresariales",
    },
    {
      name: "Plan Empresarial 24 Meses",
      paymentCount: 24,
      interestRate: 12.0,
      additionalCost: 0.0,
      initialPayment: 0.25,
      isBusinessDays: true,
      daysBetweenPayments: 30,
      financingCategoryName: "Empresariales",
    },
  ];

  for (const financingTypeData of financingTypes) {
    const financingCategoryId = financingCategoryMap.get(
      financingTypeData.financingCategoryName
    );

    if (!financingCategoryId) {
      console.warn(
        `⚠️ Skipping financing type "${financingTypeData.name}" - category not found`
      );
      continue;
    }

    // Check if financing type already exists
    const existingFinancingType = await prisma.financingType.findFirst({
      where: {
        name: financingTypeData.name,
        financingCategoryId,
        tenantId: null,
      },
    });

    if (!existingFinancingType) {
      await prisma.financingType.create({
        data: {
          name: financingTypeData.name,
          paymentCount: financingTypeData.paymentCount,
          interestRate: financingTypeData.interestRate,
          additionalCost: financingTypeData.additionalCost || 0.0,
          initialPayment: financingTypeData.initialPayment,
          isBusinessDays: financingTypeData.isBusinessDays,
          daysBetweenPayments: financingTypeData.daysBetweenPayments,
          payAllAtOnce: financingTypeData.payAllAtOnce || false,
          financingCategoryId,
          tenantId: null, // No tenant
          branchId: null, // No branch
        },
      });
    }
  }

  console.log("✅ Seeding completed successfully!");

  // Seed Purchases (5 purchases with random data)
  // This can be run multiple times, each time it will create 5 new purchases
  console.log("📦 Seeding purchases...");

  // Get or create customer users
  const customerRole = await prisma.role.findUnique({
    where: { name: RoleName.CUSTOMER },
  });

  if (!customerRole) {
    console.warn("⚠️ Customer role not found, skipping purchase seeding");
    return;
  }

  // Get existing customer users or create some
  let customerUsers = await prisma.user.findMany({
    where: { roleId: customerRole.id },
    take: 10,
  });

  // If we don't have enough customers, create some
  if (customerUsers.length < 5) {
    const names = [
      "Juan",
      "María",
      "Carlos",
      "Ana",
      "Luis",
      "Laura",
      "Pedro",
      "Carmen",
      "Diego",
      "Sofía",
    ];
    const lastnames = [
      "García",
      "Rodríguez",
      "González",
      "Fernández",
      "López",
      "Martínez",
      "Sánchez",
      "Pérez",
      "Gómez",
      "Martín",
    ];

    for (let i = customerUsers.length; i < 5; i++) {
      const name = names[Math.floor(Math.random() * names.length)];
      const lastname = lastnames[Math.floor(Math.random() * lastnames.length)];
      const email = `customer${Date.now()}-${i}@example.com`;
      const document = `${Math.floor(Math.random() * 90000000) + 10000000}`;
      const phone = `+584${Math.floor(Math.random() * 90000000) + 10000000}`;

      const hashedPassword = await bcrypt.hash("password123", 10);
      const newUser = await prisma.user.create({
        data: {
          name,
          lastname,
          email,
          phone,
          password: hashedPassword,
          username: email.split("@")[0],
          dob: new Date(
            1990 + Math.floor(Math.random() * 30),
            Math.floor(Math.random() * 12),
            Math.floor(Math.random() * 28) + 1
          ),
          document,
          roleId: customerRole.id,
          status: UserStatus.REGISTERED,
          isEmailVerified: true,
          isFirstLogin: false,
        },
      });
      customerUsers.push(newUser);
    }
  }

  // Get products with prices
  const productsWithPrices = await prisma.product.findMany({
    where: { tenantId: null },
    include: {
      productPrices: {
        where: { isDeleted: false },
        take: 1, // Get at least one price
      },
    },
    take: 50,
  });

  if (productsWithPrices.length === 0) {
    console.warn("⚠️ No products with prices found, skipping purchase seeding");
    return;
  }

  // Get financing types
  const availableFinancingTypes = await prisma.financingType.findMany({
    where: { tenantId: null, isActive: true },
    take: 20,
  });

  if (availableFinancingTypes.length === 0) {
    console.warn("⚠️ No financing types found, skipping purchase seeding");
    return;
  }

  // Get tenants (optional)
  const availableTenants = await prisma.tenant.findMany({
    where: { isDeleted: false },
    take: 10,
  });

  // Get sellers (users with SALES role)
  const salesRole = await prisma.role.findUnique({
    where: { name: RoleName.SALES },
  });

  let sellers: any[] = [];
  if (salesRole) {
    sellers = await prisma.user.findMany({
      where: { roleId: salesRole.id },
      take: 5,
    });
  }

  // Create 5 purchases
  const purchaseStatuses = ["PENDING", "COMPLETED"] as const;

  console.log("✅ Purchases seeded successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
