import { expect, test, type Page } from '@playwright/test';

const KEY = 'eindeloos/v1';

interface Save {
	streamIndex: number;
	engineId: string;
	seed: number;
	band: number;
	state: unknown;
}

/** Two hoppers, one hop from swapped. */
const almost = {
	mode: 'line-hop',
	length: 3,
	pieces: [
		{ id: 0, facing: 1, slot: 0 },
		{ id: 1, facing: -1, slot: 1 }
	],
	movesUsed: 0
};

const stuck = {
	mode: 'line-hop',
	length: 5,
	pieces: [
		{ id: 0, facing: 1, slot: 0 },
		{ id: 1, facing: 1, slot: 1 },
		{ id: 2, facing: -1, slot: 2 },
		{ id: 3, facing: -1, slot: 3 }
	],
	movesUsed: 4
};

async function seed(page: Page, save: Save) {
	await page.goto('/');
	await page.evaluate(
		([key, value]) => localStorage.setItem(key, value),
		[KEY, JSON.stringify({ contentVersion: 1, updatedAt: 0, ...save })]
	);
	await page.reload();
	await expect(page.getByTestId('board').locator('svg')).toBeVisible();
}

const saved = (page: Page): Promise<Save> =>
	page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), KEY);

test('a first visit lands at a board with one rule and Again', async ({ page }) => {
	await page.goto('/');
	await expect(page.getByRole('heading', { name: 'eindeloos' })).toBeVisible();
	await expect(page.getByTestId('board').locator('svg')).toBeVisible();
	await expect(page.getByTestId('rule')).not.toBeEmpty();
	await expect(page.getByTestId('again')).toHaveText('again');
	expect((await saved(page)).streamIndex).toBe(0);
});

test('shows no numbers anywhere', async ({ page }) => {
	await seed(page, { streamIndex: 4817, engineId: 'jump', seed: 1, band: 2, state: almost });
	const text = await page.locator('main').innerText();
	expect(text).not.toMatch(/\d/);
});

test('has no debug overlay in production', async ({ page }) => {
	await page.goto('/?debug');
	await expect(page.getByTestId('board').locator('svg')).toBeVisible();
	await expect(page.getByLabel('Debug')).toHaveCount(0);
});

test('a solve moves forward and is kept at once', async ({ page }) => {
	await seed(page, { streamIndex: 8, engineId: 'jump', seed: 1, band: 0, state: almost });
	await page.getByRole('button', { name: 'Walks right' }).click();
	await expect(page.locator('main')).toHaveAttribute('data-settling', 'true');
	expect((await saved(page)).streamIndex).toBe(9);
	await expect(page.locator('main')).toHaveAttribute('data-settling', 'false', { timeout: 5000 });
	await page.reload();
	await expect(page.getByTestId('board').locator('svg')).toBeVisible();
	expect((await saved(page)).streamIndex).toBe(9);
});

test('Again and reload both stay in the same cell', async ({ page }) => {
	// jump.deal(2, 0) is the classic two-and-two strip.
	await seed(page, { streamIndex: 3, engineId: 'jump', seed: 2, band: 0, state: stuck });
	await page.getByTestId('again').click();
	const movesUsed = async () => ((await saved(page)).state as { movesUsed: number }).movesUsed;
	await expect.poll(movesUsed).toBe(0);
	expect((await saved(page)).streamIndex).toBe(3);

	await page.getByRole('button', { name: 'Walks right' }).nth(1).click();
	await expect.poll(movesUsed).toBe(1);
	const before = await saved(page);
	await page.reload();
	await expect(page.getByTestId('board').locator('svg')).toBeVisible();
	expect(await saved(page)).toMatchObject({ streamIndex: 3, state: before.state });
});

test('a dead end states the fact, quietly', async ({ page }) => {
	await seed(page, { streamIndex: 8, engineId: 'jump', seed: 1, band: 0, state: stuck });
	await expect(page.getByTestId('rule')).toHaveText('No moves left.');
	await expect(page.getByTestId('again')).toHaveClass(/stuck/);
	expect((await saved(page)).streamIndex).toBe(8);
});

test('fits a phone', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 844 });
	await page.goto('/');
	const board = await page.getByTestId('board').boundingBox();
	const again = await page.getByTestId('again').boundingBox();
	expect(board && board.x >= 0 && board.x + board.width <= 390).toBe(true);
	expect(again && again.y + again.height <= 844).toBe(true);
});
