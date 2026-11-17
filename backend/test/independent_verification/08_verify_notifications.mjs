import { PrismaClient } from '@prisma/client';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const BASE_URL = 'http://localhost:4000/api/v1';

async function runTest() {
  console.log('===============================================================');
  console.log('TEST 8: REAL NOTIFICATIONS ENGINE & ACTIONABLE ALERTS');
  console.log('===============================================================\n');

  // 1. Authenticate Doctor
  console.log('[8.1] Authenticating doctor...');
  const loginRes = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'dr.rajan@siddhahealth.local', password: 'Password@123' }),
  });
  const { accessToken } = await loginRes.json();
  const authHeaders = { Authorization: `Bearer ${accessToken}` };

  const profileRes = await fetch(`${BASE_URL}/auth/profile`, { headers: authHeaders });
  const profile = await profileRes.json();
  const clinicId = profile.clinicId;

  // 2. Fetch Notifications Summary from API
  console.log('[8.2] Fetching notification summary from /notifications/summary API...');
  const notifRes = await fetch(`${BASE_URL}/notifications/summary`, { headers: authHeaders });
  const notifData = await notifRes.json();
  console.log('API Notification Data received:', {
    totalCount: notifData.totalCount,
    upcomingFollowUpsCount: notifData.upcomingFollowUpsCount,
    pendingApprovalsCount: notifData.pendingApprovalsCount,
    itemsCount: notifData.items.length,
  });

  // 3. Query PostgreSQL directly to verify exact match
  console.log('[8.3] Querying PostgreSQL directly to verify notification counts...');
  const prisma = new PrismaClient();

  const [dbFollowUps, dbPendingDiseases, dbPendingMeds, dbPendingSyms] = await Promise.all([
    prisma.followUp.count({
      where: {
        status: 'SCHEDULED',
        patient: { clinicId },
      },
    }),
    prisma.disease.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.medicine.count({ where: { verificationStatus: 'PENDING' } }),
    prisma.symptom.count({ where: { verificationStatus: 'PENDING' } }),
  ]);

  const dbPendingApprovals = dbPendingDiseases + dbPendingMeds + dbPendingSyms;
  console.log('PostgreSQL Direct Counts:', {
    scheduledFollowUps: dbFollowUps,
    pendingApprovals: dbPendingApprovals,
    totalExpected: dbFollowUps + dbPendingApprovals,
  });

  if (notifData.upcomingFollowUpsCount !== dbFollowUps) {
    throw new Error(`MISMATCH: Follow-ups API (${notifData.upcomingFollowUpsCount}) != DB (${dbFollowUps})`);
  }
  if (notifData.pendingApprovalsCount !== dbPendingApprovals) {
    throw new Error(`MISMATCH: Pending approvals API (${notifData.pendingApprovalsCount}) != DB (${dbPendingApprovals})`);
  }
  if (notifData.totalCount !== notifData.items.length) {
    throw new Error(`MISMATCH: totalCount (${notifData.totalCount}) != items length (${notifData.items.length})`);
  }
  console.log('✅ PASS: Notification counts derived 100% dynamically from PostgreSQL scheduled events.');

  // 4. Inspect Topbar.tsx for any legacy hardcoded notification counts
  console.log('\n[8.4] Inspecting Topbar.tsx for removal of hardcoded notification badge...');
  const topbarPath = path.join(__dirname, '../../../frontend/src/components/layout/Topbar.tsx');
  const topbarContent = fs.readFileSync(topbarPath, 'utf8');

  // Check if static '<span ...>5</span>' exists
  const hasHardcodedFive = topbarContent.includes('<span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">\n              5\n            </span>') || topbarContent.includes('>5<');
  const hasDynamicBadge = topbarContent.includes('notifications.totalCount');
  const hasNotificationDrawer = topbarContent.includes('notifications.items.map') && topbarContent.includes('Clinical Notifications');

  console.log(`Hardcoded badge '5' present: ${hasHardcodedFive ? 'YES (VIOLATION)' : 'NO'}`);
  console.log(`Dynamic totalCount badge present: ${hasDynamicBadge ? 'YES' : 'NO'}`);
  console.log(`Interactive notification drawer present: ${hasNotificationDrawer ? 'YES' : 'NO'}`);

  if (hasHardcodedFive) {
    throw new Error('AUDIT FAILURE: Static notification badge "5" is still hardcoded in Topbar!');
  }
  if (!hasDynamicBadge || !hasNotificationDrawer) {
    throw new Error('AUDIT FAILURE: Dynamic notification badge or interactive popover drawer missing!');
  }
  console.log('✅ PASS: Static badge completely removed; Topbar uses live notification engine.');

  await prisma.$disconnect();

  console.log('\n===============================================================');
  console.log('SUMMARY: Checklist Item 8 (Notifications) 100% VERIFIED');
  console.log('===============================================================\n');
}

runTest().catch((err) => {
  console.error('FATAL ERROR in Test 8:', err);
  process.exit(1);
});

