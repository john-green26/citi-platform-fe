import assert from 'node:assert/strict'
import test from 'node:test'
import {
  anonymousTarget,
  administratorDirectory,
  asInvestment,
  buildListQuery,
  canonicalBucket,
  httpFailureMessage,
  internalPath,
  isHttpSuccess,
  isSettledStatus,
  kycView,
  membershipLabel,
  moreRecords,
  performanceLabel,
  positiveAmounts,
  prefersReducedMotion,
  quantityLabel,
  RATE_LIMIT,
  readList,
  returnPath,
  shareLabel,
  SIGN_IN_LIMIT,
  signInFailure,
  signedOutTarget,
  attachmentFilename,
  isPdfPayload,
  isTotpCode,
  kycFileIssue,
  passwordIssue,
  resetTokenFromSearch,
  asHeldBond,
  asHeldStock,
  bondPurchaseAmount,
  ACCESS_GATEWAY,
  POST_CONSUME_PATH,
  clientGate,
  sessionAccess,
  ACCESS_LINK_EXPIRED,
  accessLinkRequestResult,
  EXPIRED_LINK_TITLE,
  CLIENT_CREATED_WITHOUT_EMAIL,
  clientCreateBody,
  clientCreateNotice,
  magicLinkToken,
  pathWithoutAccessToken,
  sessionHome,
  heldAssetKind,
  holdingPath,
  isProductAccount,
  matchesHoldingTab,
  productPosition,
  accountActionMessage,
  accountAlertTitle,
  showsClientFundingRequest,
  showsImmediateFunding,
  statusLabel,
  summaryBuckets,
  transactionPath,
  transactionUpdateBody,
} from '../src/lib/portal.ts'
import { barPaintPercent, performanceGeometry, pieArcLength } from '../src/lib/charts.ts'

test('settled statuses accept the API spellings', () => {
  assert.equal(isSettledStatus('Completed'), true)
  assert.equal(isSettledStatus('COMPLETED'), true)
  assert.equal(isSettledStatus(' active '), true)
  assert.equal(isSettledStatus('PENDING'), false)
  assert.equal(isSettledStatus('Failed'), false)
})

test('notification links stay inside the app', () => {
  assert.equal(internalPath('/funding', '/notifications'), '/funding')
  assert.equal(internalPath('https://example.test', '/notifications'), '/notifications')
  assert.equal(internalPath('//example.test', '/notifications'), '/notifications')
  assert.equal(internalPath('/\\funding', '/notifications'), '/notifications')
  assert.equal(internalPath(undefined, '/notifications'), '/notifications')
})

test('sign-in returns to a page the role can open', () => {
  assert.equal(returnPath('CLIENT', '/portfolio'), '/portfolio')
  assert.equal(returnPath('CLIENT', '/admin/clients'), '/')
  assert.equal(returnPath('ADMIN', '/admin/transactions'), '/admin/transactions')
  assert.equal(returnPath('ADMIN', '/account'), '/admin')
  assert.equal(returnPath('ADMIN', '/admin/login'), '/admin')
  assert.equal(returnPath('CLIENT', 'https://example.test'), '/')
})

test('signed-out visitors reach the matching sign-in screen', () => {
  assert.equal(anonymousTarget('admin', false), '/admin/login')
  assert.equal(anonymousTarget('client', false), '/login')
  assert.equal(anonymousTarget('admin', true), '/session-expired')
  assert.equal(signedOutTarget('admin'), '/admin/login')
  assert.equal(signedOutTarget(null), '/login')
})

test('amount choices drop zeroes and duplicates', () => {
  assert.deepEqual(positiveAmounts([1000, 0, 1000, 2500, -5]), [1000, 2500])
})

test('a transaction update includes the client id', () => {
  const missing = transactionUpdateBody('COMPLETED', '  ')
  assert.equal(missing.ok, false)
  const ready = transactionUpdateBody('COMPLETED', ' 10020030 ')
  assert.equal(ready.ok, true)
  if (ready.ok) {
    assert.deepEqual(ready.body, { status: 'COMPLETED', clientId: '10020030' })
    assert.equal('clientId' in ready.body, true)
  }
  assert.equal(transactionPath('DEP-1', '10020030'), '/admin/transactions/DEP-1?clientId=10020030')
})

test('administrators come from the admin list, not the client list', () => {
  const rows = administratorDirectory(
    [
      { accountId: 'c1', role: 'CLIENT', displayName: 'Client Example' },
      { accountId: 'hidden', role: 'ADMIN', displayName: 'Hidden Admin' },
    ],
    [{ accountId: 'a2', role: 'ADMIN', displayName: 'Second Admin' }],
    { accountId: 'a1', role: 'ADMIN', displayName: 'Amina Khan' },
  )
  assert.deepEqual(rows.map((row) => row.accountId), ['a1', 'a2', 'c1'])
})

test('administrator status and password errors stay as the API sent them', () => {
  assert.equal(isHttpSuccess(401), false)
  assert.equal(isHttpSuccess(422), false)
  assert.equal(httpFailureMessage(422, 'You cannot suspend your own administrator account.'), 'You cannot suspend your own administrator account.')
  assert.equal(httpFailureMessage(422, 'The last active administrator cannot be suspended.'), 'The last active administrator cannot be suspended.')
  assert.equal(httpFailureMessage(401, 'Current password is incorrect.'), 'Current password is incorrect.')
})

test('sign-in and stock quantity use the API wording', () => {
  assert.equal(signInFailure('Email or password is incorrect.'), 'Email and password do not match. Check your details and try again.')
  assert.equal(signInFailure('This account is not active.'), 'This account is not active.')
  assert.equal(signInFailure(SIGN_IN_LIMIT), SIGN_IN_LIMIT)
  assert.equal(signInFailure(RATE_LIMIT), RATE_LIMIT)
  assert.equal(quantityLabel(0), 'None available')
  assert.equal(quantityLabel(4), '4 available')
})

test('a 429 keeps the API message and is not a success', () => {
  assert.equal(isHttpSuccess(200), true)
  assert.equal(isHttpSuccess(429), false)
  assert.equal(isHttpSuccess(401), false)
  assert.equal(httpFailureMessage(429, SIGN_IN_LIMIT, 'sign-in'), SIGN_IN_LIMIT)
  assert.equal(httpFailureMessage(429, RATE_LIMIT), RATE_LIMIT)
  assert.equal(httpFailureMessage(429, '  '), RATE_LIMIT)
  assert.equal(httpFailureMessage(429, undefined, 'sign-in'), SIGN_IN_LIMIT)
  assert.equal(httpFailureMessage(401, 'This account is not active.'), 'This account is not active.')
})

test('investment and ledger windows use limit and skip', () => {
  assert.equal(buildListQuery({ skip: 0, shape: 'array' }), 'limit=100&skip=0')
  assert.equal(buildListQuery({ skip: 100, shape: 'array' }), 'limit=100&skip=100')
  assert.equal(buildListQuery({ extra: 'status=PENDING', skip: 200, shape: 'page' }), 'status=PENDING&limit=100&page=3')
  assert.equal(buildListQuery({ limit: 900, skip: -4, shape: 'array' }), 'limit=500&skip=0')
  assert.deepEqual(readList([1, 2]), { items: [1, 2], total: null, shape: 'array' })
  assert.deepEqual(readList({ items: [1], total: 140, page: 1 }), { items: [1], total: 140, shape: 'page' })
  assert.equal(moreRecords(100, 100, 0, null), true)
  assert.equal(moreRecords(3, 100, 0, null), false)
  assert.equal(moreRecords(250, 100, 0, null), false)
  assert.equal(moreRecords(100, 100, 100, 250), true)
  assert.equal(moreRecords(50, 100, 200, 250), false)
  const older = asInvestment({ investmentId: 'inv-9', name: 'Bond book', type: 'Bonds', amount: 10, status: 'Active' })
  assert.equal(older?.key, 'inv-9')
  assert.equal(older?.currentValue, 10)
  assert.equal(older?.category, 'Bonds')
  assert.equal(asInvestment({ key: 'trading', accountLabel: 'Trading · 1001', name: 'Trading', category: 'Equity', invested: 4, currentValue: 5, weight: 12, profit: 1, profitLabel: 'Growth', status: 'Active', mask: '1001' })?.accountLabel, 'Trading · 1001')
})

test('reduced motion is read from saved preferences', () => {
  assert.equal(prefersReducedMotion(null), false)
  assert.equal(prefersReducedMotion('{"motion":true}'), true)
  assert.equal(prefersReducedMotion('not-json'), false)
})

test('membership keeps the account label', () => {
  assert.equal(membershipLabel('Gold'), 'GOLD ACCOUNT')
  assert.equal(membershipLabel('Staff'), 'STAFF ACCOUNT')
  assert.equal(membershipLabel(undefined), 'GOLD ACCOUNT')
})

test('a new client is created with the typed temporary password', () => {
  const ready = clientCreateBody({ name: ' Tester ', email: ' tester@example.com ', password: 'Tester@321', confirm: 'Tester@321' })
  assert.equal(ready.ok, true)
  if (ready.ok) assert.deepEqual(ready.body, { name: 'Tester', email: 'tester@example.com', temporaryPassword: 'Tester@321' })
  assert.equal(clientCreateBody({ name: 'A', email: 'a@example.com', password: '', confirm: '' }).ok, false)
  assert.equal(clientCreateBody({ name: 'A', email: 'a@example.com', password: 'Tester@321', confirm: '' }).ok, false)
  assert.equal(clientCreateBody({ name: 'A', email: 'a@example.com', password: 'Tester@321', confirm: 'Other@321' }).ok, false)
  const mismatch = clientCreateBody({ name: 'A', email: 'a@example.com', password: 'Tester@321', confirm: 'Other@321' })
  assert.equal(mismatch.ok, false)
  if (!mismatch.ok) assert.match(mismatch.message, /must match/)
  assert.equal(clientCreateNotice(false), CLIENT_CREATED_WITHOUT_EMAIL)
  assert.equal(clientCreateNotice(false).includes('Client account created successfully.'), true)
  assert.equal(clientCreateNotice(false).includes('The access link was not sent.'), true)
  assert.equal(clientCreateNotice(false).includes('Client accounts cannot be opened because mail is not configured'), false)
  assert.equal(clientCreateNotice(true), 'Client account created successfully. The welcome email was sent.')
  assert.equal(clientCreateNotice(undefined), 'Client account created successfully. The welcome email was sent.')
})

test('an access link leaves the token behind before the gateway', () => {
  assert.equal(ACCESS_LINK_EXPIRED, 'The link you are trying to access has expired. Please verify your identity by entering your email address below.')
  assert.equal(EXPIRED_LINK_TITLE, 'Expired link')
  assert.equal(accessLinkRequestResult(true, ' person@example.com '), 'A new access link was sent to person@example.com.')
  assert.equal(accessLinkRequestResult(false, 'person@example.com'), 'No account was found for person@example.com.')
  assert.equal(magicLinkToken('/fsb/abc'), 'abc')
  assert.equal(magicLinkToken('/fsb/abc/'), 'abc')
  assert.equal(magicLinkToken('/fsb'), '')
  assert.equal(magicLinkToken('/fsb/abc/extra'), '')
  assert.equal(pathWithoutAccessToken('/fsb/abc'), '/fsb')
  assert.equal(pathWithoutAccessToken('/fsb/abc').includes('abc'), false)
  assert.equal(POST_CONSUME_PATH, '/login')
  assert.equal(POST_CONSUME_PATH.includes('abc'), false)
  assert.equal(ACCESS_GATEWAY, '/access/gateway')
  assert.equal(clientGate({ signedIn: true, recognized: true }), 'dashboard')
  assert.equal(clientGate({ signedIn: false, recognized: true }), 'login')
  assert.equal(clientGate({ signedIn: false, recognized: false }), 'expired')
  assert.equal(clientGate(null), 'expired')
  assert.equal(sessionAccess({ session: { signedIn: true, recognized: true } }).signedIn, true)
  assert.equal(sessionAccess({ recognized: true }).recognized, true)
  assert.equal(sessionAccess({ session: { signedIn: false, recognized: true } }).recognized, true)
  assert.equal(sessionAccess({}).recognized, false)
  assert.equal(sessionHome('ADMIN'), '/admin')
  assert.equal(sessionHome('CLIENT'), '/')
  assert.equal(sessionHome(''), null)
})

test('a bond assignment amount is units times face value', () => {
  assert.equal(bondPurchaseAmount('1', 1000), '1000')
  assert.equal(bondPurchaseAmount('2', 1000), '2000')
  assert.equal(bondPurchaseAmount('', 1000), null)
  assert.equal(bondPurchaseAmount('0', 1000), null)
  assert.equal(bondPurchaseAmount('1', 0), null)
  assert.equal(bondPurchaseAmount('1', undefined), null)
})

test('bond holdings stay in the bond bucket and off the trading label', () => {
  const rows = [
    { key: 'bond-1', name: 'Bond', category: 'Bond', currentValue: 100, profit: 0, profitLabel: 'Recorded change' },
    { key: 'bond-2', name: 'Test Bond', category: 'Bond', currentValue: 100, profit: 0, profitLabel: 'Recorded change' },
  ]
  assert.equal(canonicalBucket(rows[0]).id, 'bonds')
  assert.equal(canonicalBucket({ key: 'plot', name: 'Warehouse', category: 'Property' }).label, 'Property')
  const cards = summaryBuckets(rows)
  assert.equal(cards.find((card) => card.key === 'bonds')?.value, 200)
  assert.equal(cards.find((card) => card.key === 'trading')?.value, 0)
  const doubled = summaryBuckets([
    { key: 'bonds', name: 'Bond investments', category: 'Bonds', currentValue: 1000, profit: 0, profitLabel: 'Capital appreciation' },
    { key: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', category: 'Fixed income', currentValue: 1000, profit: 0, profitLabel: 'Recorded change' },
  ])
  assert.equal(doubled.find((card) => card.key === 'bonds')?.value, 1000)
  const holdingOnly = summaryBuckets([
    { key: 'bonds', name: 'Bond investments', category: 'Bonds', currentValue: 0, profit: 0, profitLabel: 'Capital appreciation' },
    { key: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', category: 'Fixed income', currentValue: 1000, profit: 0, profitLabel: 'Recorded change' },
  ])
  assert.equal(holdingOnly.find((card) => card.key === 'bonds')?.value, 1000)
  assert.equal(shareLabel(50, 200), '50.0%')
  assert.equal(shareLabel(0, 0), '—')
  assert.equal(performanceLabel({ key: 'bond-1', category: 'Bond', name: 'Bond', profitLabel: 'Recorded change' }), 'Capital appreciation')
})

test('account documents are not treated as a KYC submission', () => {
  const view = kycView()
  assert.equal(view.lastSubmitted, 'Not submitted')
  assert.equal(view.requirements.every((row) => row.status === 'Not submitted' && row.submitted === '—'), true)
  assert.equal(view.bannerBody.includes('not verification evidence'), true)
})

test('a statement download uses the PDF the API returns', () => {
  assert.equal(attachmentFilename('attachment; filename="account-statement.pdf"', 'statement.pdf'), 'account-statement.pdf')
  assert.equal(attachmentFilename(null, 'statement.pdf'), 'statement.pdf')
  const pdf = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d])
  assert.equal(isPdfPayload('application/pdf', pdf), true)
  assert.equal(isPdfPayload('text/plain', pdf), false)
  assert.equal(isPdfPayload('application/pdf', new Uint8Array([0x7b])), false)
})

test('funding, reset, and verification follow the account role', () => {
  assert.equal(showsClientFundingRequest('CLIENT'), false)
  assert.equal(showsClientFundingRequest('ADMIN'), false)
  assert.equal(accountAlertTitle('KYC_REQUIRED', 'Identity verification must be approved before this client can receive funds or assets. Current status: PENDING.'), 'KYC not approved')
  assert.equal(accountAlertTitle('INSUFFICIENT_CASH', 'The client does not have enough available cash for this transaction.'), 'Insufficient cash')
  assert.equal(accountAlertTitle('ACCOUNT_NOT_ACTIVE', 'This client account is not active, so funds and assets cannot be assigned.'), 'Account suspended')
  assert.equal(accountActionMessage('KYC_REQUIRED', 'Identity verification must be approved before this client can receive funds or assets. Current status: PENDING.', 'fallback'), 'Identity verification must be approved before this client can receive funds or assets. Current status: PENDING.')
  assert.equal(accountActionMessage('INSUFFICIENT_CASH', undefined, 'fallback'), 'Insufficient cash.')
  assert.equal(accountActionMessage('ACCOUNT_NOT_ACTIVE', 'This client account is not active, so funds and assets cannot be assigned.', 'fallback'), 'This client account is not active, so funds and assets cannot be assigned.')
  assert.equal(statusLabel('DRAFT'), 'Draft')
  assert.equal(statusLabel('PENDING'), 'Pending review')
  assert.equal(statusLabel('COMPLETED'), 'Completed')
  assert.equal(statusLabel('FAILED'), 'Failed')
  assert.equal(statusLabel('CANCELLED'), 'Cancelled')
  assert.equal(statusLabel('REVERSED'), 'Reversed')
  assert.equal(showsImmediateFunding('ADMIN'), true)
  assert.equal(showsImmediateFunding('CLIENT'), false)
  assert.equal(resetTokenFromSearch('?token=' + 'a'.repeat(64)), 'a'.repeat(64))
  assert.equal(resetTokenFromSearch('?token=short'), '')
  assert.equal(isTotpCode('123456'), true)
  assert.equal(isTotpCode('12345'), false)
  assert.equal(passwordIssue('short', 'short'), 'Your password should include 8+ characters, an uppercase letter, a lowercase letter, and a number or symbol.')
  assert.equal(passwordIssue('Password1', 'Password2'), 'Enter the same password in both fields.')
  assert.equal(passwordIssue('Password1', 'Password1'), '')
  assert.equal(kycFileIssue('PASSPORT', null), 'Attach a PDF, JPEG, or PNG.')
  assert.equal(kycFileIssue('OTHER', { name: 'a.pdf', type: 'application/pdf' }).includes('document type'), true)
  assert.equal(kycFileIssue('PASSPORT', { name: 'id.pdf', type: 'application/pdf' }), '')
  const pending = kycView({
    status: 'PENDING',
    submittedAt: '2026-10-01T00:00:00.000Z',
    documentCount: 1,
    requirements: [{ label: 'Photo identity document', status: 'PENDING' }],
    documents: [{ fileName: 'passport.pdf', status: 'PENDING', uploadedAt: '2026-10-01T00:00:00.000Z' }],
  })
  assert.equal(pending.status, 'Pending review')
  assert.equal(pending.documentCount, '1')
  assert.equal(pending.requirements[0]?.status, 'Pending review')
})

test('product accounts are not listed as client holdings', () => {
  const bond = { key: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', category: 'Fixed income', mask: 'AAPL-BOND-2026-01', accountLabel: 'Apple 7.50% Test Bond · AAPL-BOND-2026-01' }
  const stock = { key: 'stk-1', name: 'Apple', category: 'Equities & funds', mask: 'AAPL', accountLabel: 'Apple · AAPL' }
  const buckets = [
    { key: 'bonds', name: 'Bond investments', mask: '•••• 4816', accountLabel: 'Bonds · •••• 4816', category: 'Bonds' },
    { key: 'trading', name: 'Trading', mask: '•••• 3690', accountLabel: 'Trading · •••• 3690', category: 'Trading' },
    { key: 'deposits', name: 'Term deposit account', mask: '•••• 5954', accountLabel: 'Term deposit · •••• 5954', category: 'Term deposits' },
  ]
  for (const row of buckets) assert.equal(isProductAccount(row), true)
  assert.equal(isProductAccount(bond), false)
  assert.equal(isProductAccount(stock), false)
  assert.equal(matchesHoldingTab(bond, 'all'), true)
  assert.equal(matchesHoldingTab(bond, 'bonds'), true)
  assert.equal(matchesHoldingTab(bond, 'trading'), false)
  assert.equal(matchesHoldingTab(stock, 'stocks'), true)
  assert.equal(matchesHoldingTab(stock, 'trading'), true)
  assert.equal(matchesHoldingTab(buckets[0], 'bonds'), false)
  assert.equal(matchesHoldingTab(buckets[2], 'deposits'), false)
})

test('a bond or stock holding does not use the investment path', () => {
  assert.equal(heldAssetKind('bond-b4f3534925f7'), 'bond')
  assert.equal(heldAssetKind('stk-a1b2c3d4e5f6'), 'stock')
  assert.equal(heldAssetKind('inv-a1b2c3d4e5f6'), null)
  assert.equal(heldAssetKind('trading'), null)
  assert.equal(heldAssetKind('bonds'), null)
  assert.equal(holdingPath('bond-b4f3534925f7'), '/assets/bond-b4f3534925f7')
  assert.equal(holdingPath('stk-a1b2c3d4e5f6'), '/assets/stk-a1b2c3d4e5f6')
  assert.equal(holdingPath('inv-a1b2c3d4e5f6'), '/investments/inv-a1b2c3d4e5f6')
  const bond = asHeldBond({
    bond: { bondId: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', code: 'AAPL-BOND', faceValue: 1000, status: 'ACTIVE' },
    holding: { units: 1, amount: 1000, status: 'ACTIVE' },
  })
  assert.equal(bond?.name, 'Apple 7.50% Test Bond')
  assert.equal(bond?.code, 'AAPL-BOND')
  assert.equal(bond?.faceValue, 1000)
  assert.equal(bond?.units, 1)
  assert.equal(bond?.amount, 1000)
  assert.equal(bond?.status, 'ACTIVE')
  assert.equal(asHeldBond({ bond: { name: 'Apple 7.50% Test Bond', code: 'AAPL-BOND', faceValue: 1000 }, holding: null }), null)
  const stock = asHeldStock({
    stock: { stockId: 'stk-a1b2c3d4e5f6', companyName: 'Apple', symbol: 'AAPL', currentPrice: 180 },
    holding: { units: 2, amount: 360, status: 'ACTIVE' },
  })
  assert.equal(stock?.name, 'Apple')
  assert.equal(stock?.code, 'AAPL')
  assert.equal(stock?.price, 180)
  assert.equal(stock?.units, 2)
  assert.equal(stock?.amount, 360)
})

test('an empty bond account uses the product holding total', () => {
  const detail = asInvestment({
    key: 'bonds',
    name: 'Bond investments',
    category: 'Bonds',
    currentValue: 0,
    invested: 0,
    weight: 0,
    portfolioShare: 0,
    holdings: [
      { key: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', amount: 1000, units: 1, status: 'ACTIVE' },
    ],
    transactions: [
      { reference: 'TX-1', title: 'Bond purchase', dateLabel: '7 Oct 2026', amount: -1000, status: 'COMPLETED' },
    ],
  })
  assert.equal(detail?.holdings[0]?.name, 'Apple 7.50% Test Bond')
  assert.equal(detail?.holdings[0]?.amount, 1000)
  assert.equal(detail?.activity[0]?.title, 'Bond purchase')
  assert.equal(detail?.activity[0]?.amount, -1000)
  const position = productPosition(detail!, detail!.holdings, 1000, 1000, detail!.holdingTotal)
  assert.equal(position.currentValue, 1000)
  assert.equal(position.invested, 1000)
  assert.equal(position.weight, 100)
  const untouched = productPosition({ currentValue: 0, invested: 0, weight: 0, portfolioShare: 0 }, [], 1000, 1000, 0)
  assert.equal(untouched.currentValue, 0)
  assert.equal(untouched.invested, 0)
  const recorded = asInvestment({
    key: 'bonds',
    name: 'Bond investments',
    currentValue: 1000,
    invested: 1000,
    weight: 100,
    holdingTotal: 1000,
    holdings: [{ bondId: 'bond-b4f3534925f7', name: 'Apple 7.50% Test Bond', currentValue: 1000 }],
    activity: [{ reference: 'TX-2', type: 'BOND_PURCHASE', amount: -1000, status: 'COMPLETED', date: '2026-10-07T00:00:00.000Z' }],
  })
  assert.equal(productPosition(recorded!, recorded!.holdings, 1000, 1000, recorded!.holdingTotal).currentValue, 1000)
  assert.equal(recorded?.activity[0]?.title, 'Bond purchase')
  assert.equal(holdingPath(recorded!.holdings[0]!.key), '/assets/bond-b4f3534925f7')
  const nested = asInvestment({
    key: 'bonds',
    name: 'Bond investments',
    currentValue: 0,
    invested: 0,
    holdings: [{ bondId: 'bond-b4f3534925f7', amount: 1000, units: 1, status: 'ACTIVE', bond: { name: 'Apple 7.50% Test Bond', code: 'AAPL-BOND' } }],
  })
  assert.equal(nested?.holdings[0]?.name, 'Apple 7.50% Test Bond')
  assert.equal(productPosition(nested!, nested!.holdings, 1000, 1000).currentValue, 1000)
})

test('a zero balance paints no bar or pie slice', () => {
  assert.equal(barPaintPercent(0, 0), 0)
  assert.equal(barPaintPercent(0, 1), 0)
  assert.equal(barPaintPercent(1000, 1), 100)
  assert.equal(barPaintPercent(1000, 0), 0)
  assert.equal(pieArcLength(0, 100), 0)
  assert.equal(pieArcLength(0.2, 100), 0)
  assert.equal(pieArcLength(100, 100), 100)
})

test('one performance point does not invent a negative axis', () => {
  const single = performanceGeometry([{ label: '5 Oct', value: 100 }])
  assert.equal(single.kind, 'single')
  if (single.kind === 'single') {
    assert.equal(single.low, 0)
    assert.ok(single.high > 100)
    assert.equal(single.coords.length, 1)
  }
  assert.equal(performanceGeometry([]).kind, 'empty')
  const series = performanceGeometry([{ label: '1 Oct', value: 80 }, { label: '5 Oct', value: 100 }])
  assert.equal(series.kind, 'series')
})
