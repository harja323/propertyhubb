require("dotenv").config();
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
function daysFromNow(n) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}
function rand(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}
function pick(arr) {
  return arr[rand(0, arr.length - 1)];
}

const SOURCES = ["airbnb", "booking", "agoda", "trip", "manual"];
const GUESTS = [
  "Budi Santoso", "Siti Aminah", "John Doe", "Rina Wati", "Michael Tan",
  "Dewi Lestari", "Ahmad Fauzi", "Sarah Chen", "Rudi Hartono", "Linda Wijaya",
  "Putri Amelia", "Bayu Pratama", "Indra Kusuma", "Maya Sari", "Eko Prasetyo",
  "Citra Dewi", "Hendra Gunawan", "Nina Marlina", "Andi Susanto", "Lina Halim"
];

async function main() {
  console.log("?? Seeding demo data...\n");

  // Hapus data lama (kecuali user admin)
  console.log("???  Membersihkan data lama...");
  await prisma.booking.deleteMany({});
  await prisma.blockedDate.deleteMany({});
  await prisma.otaSource.deleteMany({});
  await prisma.unit.deleteMany({});
  await prisma.property.deleteMany({});
  console.log("   ? Bersih\n");

  // Buat 3 properti
  console.log("?? Membuat 3 properti...");
  const p1 = await prisma.property.create({
    data: { name: "Grand Melati Hotel", address: "Jl. Merdeka 1, Jakarta", timezone: "Asia/Jakarta" },
  });
  const p2 = await prisma.property.create({
    data: { name: "Hotel Nusantara", address: "Jl. Sudirman 88, Bandung", timezone: "Asia/Jakarta" },
  });
  const p3 = await prisma.property.create({
    data: { name: "Villa Bali Retreat", address: "Jl. Pantai Kuta, Bali", timezone: "Asia/Makassar" },
  });
  console.log("   ? 3 properti dibuat\n");

  // Buat 15 unit
  console.log("???  Membuat 15 unit...");
  const unitsData = [
    // Grand Melati (6 unit)
    { propertyId: p1.id, name: "101", type: "Deluxe", roomCount: 1, basePrice: 450000 },
    { propertyId: p1.id, name: "102", type: "Deluxe", roomCount: 1, basePrice: 450000 },
    { propertyId: p1.id, name: "103", type: "Standard", roomCount: 1, basePrice: 350000 },
    { propertyId: p1.id, name: "201", type: "Suite", roomCount: 1, basePrice: 800000 },
    { propertyId: p1.id, name: "202", type: "Suite", roomCount: 1, basePrice: 800000 },
    { propertyId: p1.id, name: "301", type: "Penthouse", roomCount: 1, basePrice: 1500000 },
    // Hotel Nusantara (5 unit)
    { propertyId: p2.id, name: "A-01", type: "Standard", roomCount: 1, basePrice: 300000 },
    { propertyId: p2.id, name: "A-02", type: "Standard", roomCount: 1, basePrice: 300000 },
    { propertyId: p2.id, name: "A-03", type: "Deluxe", roomCount: 1, basePrice: 400000 },
    { propertyId: p2.id, name: "B-01", type: "Deluxe", roomCount: 1, basePrice: 400000 },
    { propertyId: p2.id, name: "B-02", type: "Suite", roomCount: 1, basePrice: 700000 },
    // Villa Bali (4 unit)
    { propertyId: p3.id, name: "V1", type: "1BR Villa", roomCount: 1, basePrice: 1200000 },
    { propertyId: p3.id, name: "V2", type: "1BR Villa", roomCount: 1, basePrice: 1200000 },
    { propertyId: p3.id, name: "V3", type: "2BR Villa", roomCount: 2, basePrice: 2000000 },
    { propertyId: p3.id, name: "V4", type: "2BR Villa", roomCount: 2, basePrice: 2000000 },
  ];
  const units = [];
  for (const u of unitsData) {
    const created = await prisma.unit.create({ data: u });
    units.push(created);
  }
  console.log("   ? 15 unit dibuat\n");

  // Buat OTA Sources
  console.log("?? Membuat OTA sources...");
  const crypto = require("crypto");
  for (const u of units) {
    const platforms = ["airbnb", "booking"];
    if (u.roomCount === 1) platforms.push("agoda");
    platforms.push("trip");
    for (const platform of platforms) {
      await prisma.otaSource.create({
        data: {
          unitId: u.id,
          platform,
          connectionType: "ical",
          importUrl: "http://127.0.0.1:3000/sample.ics",
          importEnabled: platform === "airbnb" || platform === "booking",
          exportToken: crypto.randomBytes(16).toString("hex"),
          lastSyncStatus: "ok",
          lastSyncMessage: "Demo seed",
        },
      });
    }
  }
  console.log("   ? OTA sources dibuat\n");

  // Buat booking
  console.log("?? Membuat 40+ booking...");
  let bookingCount = 0;
  const statuses = ["booked", "booked", "booked", "checked_in", "checked_out"];
  for (let i = 0; i < 45; i++) {
    const unit = pick(units);
    const startOffset = rand(-20, 60); // dari 20 hari lalu sampai 60 hari ke depan
    const duration = rand(1, 5);
    const checkIn = daysFromNow(startOffset);
    const checkOut = daysFromNow(startOffset + duration);
    if (checkOut <= checkIn) continue;

    const source = pick(SOURCES);
    const isPast = checkIn < new Date();
    const status = isPast ? pick(["checked_out", "checked_out", "booked"]) : "booked";
    const guest = pick(GUESTS);

    await prisma.booking.create({
      data: {
        unitId: unit.id,
        source,
        externalUid: source !== "manual" ? `demo-${source}-${i}-${Date.now()}` : null,
        guestName: source === "manual" || status !== "booked" ? guest : null,
        guestPhone: "08" + rand(1000000000, 9999999999),
        checkIn,
        checkOut,
        status,
        totalPrice: unit.basePrice * duration,
        notes: source === "manual" ? "Booking manual demo" : null,
        checkedInAt: status === "checked_in" || status === "checked_out" ? checkIn : null,
        checkedOutAt: status === "checked_out" ? checkOut : null,
      },
    });
    bookingCount++;
  }
  console.log(`   ? ${bookingCount} booking dibuat\n`);

  // Buat beberapa block
  console.log("?? Membuat block maintenance...");
  const blockReasons = ["Maintenance AC", "Renovasi kamar mandi", "Deep cleaning", "Perbaikan listrik"];
  for (let i = 0; i < 5; i++) {
    const unit = pick(units);
    const startOffset = rand(10, 45);
    await prisma.blockedDate.create({
      data: {
        unitId: unit.id,
        startDate: daysFromNow(startOffset),
        endDate: daysFromNow(startOffset + rand(1, 3)),
        reason: pick(blockReasons),
      },
    });
  }
  console.log("   ? 5 block dibuat\n");

  // Summary
  const stats = {
    properties: await prisma.property.count(),
    units: await prisma.unit.count(),
    otaSources: await prisma.otaSource.count(),
    bookings: await prisma.booking.count(),
    blocks: await prisma.blockedDate.count(),
    users: await prisma.user.count(),
  };
  console.log("---------------------------------------");
  console.log("  ?? SEED SELESAI");
  console.log("---------------------------------------");
  console.log(`  Properti     : ${stats.properties}`);
  console.log(`  Unit         : ${stats.units}`);
  console.log(`  OTA Sources  : ${stats.otaSources}`);
  console.log(`  Booking      : ${stats.bookings}`);
  console.log(`  Block        : ${stats.blocks}`);
  console.log(`  User (admin) : ${stats.users}`);
  console.log("---------------------------------------\n");
}

main()
  .catch(function (e) { console.error(e); process.exit(1); })
  .finally(function () { prisma.$disconnect(); });
