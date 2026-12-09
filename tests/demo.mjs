// Walks through the whole demo story in a browser. Run against a server started with a fresh database.
import fs from 'node:fs';
import puppeteer from 'puppeteer-core';

const B = process.env.BASE_URL ?? 'http://localhost:3500';
const CHROME = process.env.CHROME_PATH ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const SHOTS = process.env.SHOTS;
const PASSWORD = process.env.DEMO_PASSWORD ?? '';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const check = (name, ok, detail = '') => { results.push(ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? `  (${detail})` : ''}`); };

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true });
const errors = [];
async function page(mobile) {
  const p = await (await browser.createBrowserContext()).newPage();
  await p.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true } : { width: 1440, height: 960 });
  p.on('pageerror', (e) => errors.push(e.message));
  return p;
}
const go = (p, u) => p.goto(u.startsWith('http') ? u : B + u, { waitUntil: 'networkidle0', timeout: 60000 });
const text = (p) => p.evaluate(() => document.body.innerText);
const click = (p, label) => p.evaluate((l) => { const all = [...document.querySelectorAll('button, a')]; (all.find((b) => b.textContent.trim() === l) ?? all.find((b) => b.textContent.trim().startsWith(l))).click(); }, label);
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: `${SHOTS}/${name}.png` }); } };
const clock = async (p, label) => { await go(p, '/dashboard'); await click(p, label); await wait(1500); };
const kinds = (p) => p.$$eval('[data-message]', (els) => els.map((e) => e.dataset.message));
const bday = new Date(Date.now() + 20 * 864e5).toISOString().slice(0, 10);

async function presenter() {
  const p = await page(false);
  await go(p, '/dashboard');
  if (PASSWORD) {
    await p.type('input[name=password]', PASSWORD);
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), click(p, 'Continue')]);
  }
  return p;
}

try {
  if (PASSWORD) {
    const anon = await page(false);
    await go(anon, '/dashboard');
    check('dashboard asks for the password', anon.url().includes('/login'));
    await anon.type('input[name=password]', 'wrong-password');
    await click(anon, 'Continue'); await wait(1500);
    check('a wrong password is refused', (await text(anon)).includes('isn’t right'));
  }
  const dash = await presenter();
  await go(dash, '/dashboard/settings');
  await click(dash, 'Reset demo'); await wait(2000);
  await go(dash, '/dashboard');
  check('dashboard loads with sample customers', (await text(dash)).includes('Customers') && /\n36\n/.test(await text(dash)));
  await shot(dash, '01-dashboard');

  const joinUrl = await dash.$eval('a[href^="/join?d="]', (e) => e.href);
  const emily = await page(true);
  await go(emily, joinUrl);
  await shot(emily, '02-join');
  await emily.type('input[name=name]', 'Emily Johnson');
  await emily.type('input[name=email]', 'emily@example.com');
  await emily.type('input[name=phone]', '+2348031234567');
  await emily.$eval('input[name=birthday]', (e, v) => { e.value = v; }, bday);
  await Promise.all([emily.waitForNavigation({ waitUntil: 'networkidle0' }), click(emily, 'Get my reward')]);
  const code = await emily.$eval('[data-reward=welcome] [data-code]', (e) => e.textContent).catch(() => '');
  check('Emily gets her welcome code at once', /^APP-[A-Z2-9]{4}$/.test(code), code);
  await shot(emily, '03-welcome');
  const meUrl = emily.url().split('?')[0];
  const man = await emily.evaluate(async () => { const h = document.querySelector('link[rel=manifest]')?.getAttribute('href'); return h ? (await fetch(h)).json() : null; });
  check('guest page has an app manifest named after the restaurant', man?.name === 'Ember & Oak Grill' && man.start_url === new URL(meUrl).pathname, man?.name);
  const icon = await emily.evaluate(async (src) => (await fetch(src)).headers.get('content-type'), man.icons[0].src);
  check('app icon renders', icon === 'image/png', icon);
  const cdp = await emily.createCDPSession();
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  const blockers = installabilityErrors.map((e) => e.errorId).filter((id) => id !== 'in-incognito');
  check('Chrome considers it installable', blockers.length === 0, blockers.join(','));
  const iphone = await page(true);
  await iphone.setUserAgent('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1');
  await go(iphone, meUrl);
  check('iPhone users are shown how to add it to the home screen', (await text(iphone)).includes('Add to Home Screen'));
  await shot(iphone, '03b-install-ios');

  const phone = await browser.defaultBrowserContext().newPage();
  await phone.setViewport({ width: 390, height: 844, isMobile: true });
  phone.on('pageerror', (e) => errors.push(e.message));
  await go(phone, meUrl);
  await phone.waitForSelector('[data-push]');
  check('guest is offered notifications', (await phone.$eval('[data-push]', (e) => e.dataset.push)) === 'ask');
  await browser.defaultBrowserContext().overridePermissions(B, ['notifications']);
  await click(phone, 'Turn on');
  await phone.waitForSelector('[data-push=on]', { timeout: 20000 }).catch(() => {});
  check('turning on notifications registers the phone', !!(await phone.$('[data-push=on]')));
  await shot(phone, '03c-push-on');
  const token = new URL(meUrl).pathname.split('/')[2];
  const bad = await fetch(B + '/api/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ token: 'abcdefghij-nope', subscription: { endpoint: 'https://example.com/x', keys: { p256dh: 'x', auth: 'y' } } }) });
  check('unknown guests cannot subscribe', bad.status === 404, token.slice(0, 4));

  await go(dash, '/dashboard');
  check('dashboard shows Emily joining', (await dash.$eval('[data-feed]', (e) => e.innerText)).includes('Emily Johnson'));

  check('guests can invite friends from the start', !!(await emily.$('[data-invite-card=open]')));
  await click(emily, 'Book a table');
  await emily.waitForSelector('[data-message=reply]', { timeout: 10000 }).catch(() => {});
  check('guest can reply from their phone', !!(await emily.$('[data-message=reply]')));
  await go(dash, '/dashboard');
  const badge = await dash.$eval('[data-unread]', (e) => e.textContent).catch(() => '');
  check('dashboard shows unread replies', Number(badge) >= 1, badge);
  await go(dash, '/dashboard/inbox');
  check('newest reply is at the top of the inbox', (await dash.$eval('[data-conversations] li', (e) => e.innerText)).includes('Emily Johnson'));
  await shot(dash, '06b-inbox');
  await dash.type('[data-staff-reply] textarea', 'Yes! Your table for Saturday at 7 PM is booked.');
  await click(dash, 'Send'); await wait(2000);
  await go(emily, meUrl);
  check('guest sees the staff reply', (await kinds(emily)).includes('staff_reply'));
  let replyNote = [];
  for (let i = 0; i < 20 && !replyNote.length; i++) {
    await wait(1000);
    replyNote = (await phone.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => n.body))).filter((b) => b.includes('Saturday at 7 PM'));
  }
  check('staff reply arrives as a phone notification', replyNote.length > 0);
  await click(emily, 'STOP offers');
  await emily.waitForSelector('[data-message=stop_ack]', { timeout: 10000 }).catch(() => {});
  check('replying STOP unsubscribes from offers', !!(await emily.$('[data-message=stop_ack]')));
  await click(emily, 'START offers');
  await emily.waitForSelector('[data-message=start_ack]', { timeout: 10000 }).catch(() => {});
  check('replying START subscribes again', !!(await emily.$('[data-message=start_ack]')));
  await shot(emily, '05b-chat');

  await clock(dash, '+2 hours');
  let shown = [];
  for (let i = 0; i < 20 && !shown.length; i++) {
    await wait(1000);
    shown = await phone.evaluate(async () => (await (await navigator.serviceWorker.ready).getNotifications()).map((n) => n.title + ': ' + n.body));
  }
  check('the feedback request arrives as a phone notification', shown.some((t) => t.includes('How was everything')), shown[0]);
  await go(emily, meUrl);
  check('feedback request arrives after the meal', (await kinds(emily)).includes('feedback'));
  await click(emily, 'Rate your visit'); await emily.waitForSelector('[role=radiogroup]');
  await emily.click('[aria-label="5 stars"]'); await click(emily, 'Send');
  await emily.waitForSelector('[data-result]');
  check('5 stars leads to a Google review', (await emily.$eval('[data-result]', (e) => e.dataset.result)) === 'review');
  await shot(emily, '04-review');

  await clock(dash, '+7 days');
  await go(emily, meUrl);
  check('day-7 “we still owe you” reminder', (await kinds(emily)).includes('reminder'));
  await shot(emily, '05-reminder');

  await go(dash, '/dashboard/redeem');
  await dash.type('input[name=code]', code.toLowerCase());
  await click(dash, 'Redeem'); await dash.waitForSelector('[role=status]');
  check('staff redeem the code', (await text(dash)).includes('redeemed for Emily Johnson'));
  await shot(dash, '06-redeem');
  await dash.type('input[name=code]', code); await click(dash, 'Redeem'); await wait(1200);
  check('a code can only be used once', (await text(dash)).includes('already used'));

  await go(emily, meUrl);
  const k = await kinds(emily);
  check('visit is thanked and points added', k.includes('visit'), k.join(','));
  check('invite can be shared on WhatsApp', decodeURIComponent(await emily.$eval('[data-whatsapp]', (e) => e.href)).includes('ref='));
  await click(emily, 'Show code');
  check('invite code can be scanned at the table', !!(await emily.$('[data-invite-qr] svg')));
  await shot(emily, '07b-invite');
  const invite = await emily.$eval('[data-invite]', (e) => e.href);
  await shot(emily, '07-friend-unlock');

  const grace = await page(true);
  await go(grace, invite);
  check('friend sees who invited them', (await text(grace)).includes('Emily invited you'));
  await grace.type('input[name=name]', 'Grace Adeyemi');
  await grace.type('input[name=email]', 'grace@example.com');
  await grace.type('input[name=phone]', '+2348039876543');
  await grace.$eval('input[name=birthday]', (e) => { e.value = '1994-03-18'; });
  await Promise.all([grace.waitForNavigation({ waitUntil: 'networkidle0' }), click(grace, 'Get my reward')]);
  check('friend gets the shared discount', !!(await grace.$('[data-reward=friend]')));
  await go(emily, meUrl);
  check('Emily is told her friend joined', (await kinds(emily)).includes('friend_joined'));
  check('no reward for Emily until the friend visits', !(await emily.$('[data-reward=friend]')));
  const graceCode = await grace.$eval('[data-reward=friend] [data-code]', (e) => e.textContent);
  await go(dash, '/dashboard/redeem');
  await dash.type('input[name=code]', graceCode);
  await click(dash, 'Redeem'); await dash.waitForSelector('[role=status]');
  await go(emily, meUrl);
  check('Emily is rewarded when her friend makes a first visit', (await kinds(emily)).some((x) => x.startsWith('friend_visited')) && !!(await emily.$('[data-reward=friend]')));
  check('invite card shows friends joined and visited', (await emily.$eval('[data-invite-stats]', (e) => e.innerText)).includes('1 visited'));
  await shot(emily, '07c-friend-reward');

  await go(dash, '/dashboard');
  await click(dash, 'Emily’s birthday'); await wait(1500);
  await go(emily, meUrl);
  check('birthday treat a week before', (await kinds(emily)).some((x) => x.startsWith('birthday_soon')) && !!(await emily.$('[data-reward=birthday]')));
  await shot(emily, '08-birthday');

  await go(dash, '/dashboard/campaigns');
  await click(dash, 'Send to'); await wait(2000);
  check('campaign goes only to subscribers', /Sent to 3\d customers who agreed/.test(await text(dash)));
  await go(emily, meUrl);
  check('Emily receives the campaign offer', (await kinds(emily)).includes('campaign'));
  await clock(dash, '+1 day');
  await go(dash, '/dashboard/campaigns');
  const came = Number(await dash.$eval('[data-redeemed]', (e) => e.textContent));
  check('customers come in for the offer', came > 0, `${came} came in`);
  await shot(dash, '09-campaign');

  await go(dash, '/dashboard/customers');
  await shot(dash, '10-customers');
  await go(dash, '/dashboard/qr');
  check('printable table QR card', !!(await dash.$('svg')));
  await shot(dash, '11-qr');
  await go(dash, '/dashboard');
  await shot(dash, '12-dashboard-after');
  const other = await presenter();
  await go(other, '/dashboard/customers');
  const t2 = await text(other);
  check('another presenter gets their own separate demo', !t2.includes('Emily Johnson') && t2.includes('36 people'));
  await go(other, '/dashboard/campaigns');
  check('their campaigns are separate too', (await text(other)).includes('No campaigns yet'));

  check('no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
} finally {
  await browser.close();
}
const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
