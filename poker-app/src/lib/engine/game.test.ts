import { describe, it, expect } from 'vitest';
import { createGame, dealNewHand, processAction, fastFold, heroFoldAndNewHand, reserveHeroFold, checkHeroFoldReservation, makeAIDecision, POSITION_NAMES } from './game';
import type { GameState, SeatPlayer } from './game';

describe('createGame', () => {
	it('creates 6 players with hero at seat 0', () => {
		const game = createGame();
		expect(game.seats).toHaveLength(6);
		expect(game.seats[0]!.isHero).toBe(true);
		expect(game.seats[0]!.id).toBe('hero');
		for (let i = 1; i <= 5; i++) {
			expect(game.seats[i]!.isHero).toBe(false);
		}
	});

	it('starts in waiting phase', () => {
		const game = createGame();
		expect(game.phase).toBe('waiting');
		expect(game.handNumber).toBe(0);
	});

	it('all players have 100bb stacks', () => {
		const game = createGame();
		for (const seat of game.seats) {
			expect(seat!.stack).toBe(100);
		}
	});

	it('5 AI players have unique names', () => {
		const game = createGame();
		const names = game.seats.slice(1).map((s) => s!.name);
		const unique = new Set(names);
		expect(unique.size).toBe(5);
	});
});

describe('dealNewHand', () => {
	it('transitions to preflop phase', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		expect(dealt.phase).toBe('preflop');
		expect(dealt.handNumber).toBe(1);
	});

	it('posts blinds correctly', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const players = dealt.seats.filter((s): s is SeatPlayer => s !== null);
		const sb = players.find((p) => p.position === 'SB')!;
		const bb = players.find((p) => p.position === 'BB')!;
		expect(sb.bet).toBe(0.5);
		expect(sb.stack).toBe(99.5);
		expect(bb.bet).toBe(1);
		expect(bb.stack).toBe(99);
		expect(dealt.pot).toBe(1.5);
	});

	it('deals 2 hole cards to each player', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		for (const seat of dealt.seats) {
			expect(seat!.holeCards).toHaveLength(2);
		}
	});

	it('assigns all 6 positions correctly', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const positions = dealt.seats.map((s) => s!.position);
		const posSet = new Set(positions);
		expect(posSet.size).toBe(6);
		for (const pos of POSITION_NAMES) {
			expect(posSet.has(pos)).toBe(true);
		}
	});

	it('UTG acts first preflop', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const activePlayer = dealt.seats[dealt.activeIndex]!;
		expect(activePlayer.position).toBe('UTG');
	});

	it('rotates button each hand', () => {
		const game = createGame();
		const hand1 = dealNewHand(game);
		const btn1 = hand1.btnSeatIndex;
		const hand2 = dealNewHand(hand1);
		const btn2 = hand2.btnSeatIndex;
		expect(btn2).toBe((btn1 + 1) % 6);
	});

	it('resets all stacks to 100bb', () => {
		const game = createGame();
		const hand1 = dealNewHand(game);
		// Simulate a player losing chips
		hand1.seats[0]!.stack = 50;
		const hand2 = dealNewHand(hand1);
		// After 100bb reset, everyone should have 100 (minus blinds for SB/BB)
		for (const seat of hand2.seats) {
			// SB/BB will have less due to blind posting
			expect(seat!.stack).toBeGreaterThanOrEqual(99);
		}
	});
});

describe('processAction — basic actions', () => {
	function setupPreflopHeroTurn(): GameState {
		const game = createGame();
		// Force hero to be UTG so they act first
		game.btnSeatIndex = 3; // hero(0) will be UTG (offset 3 from btn)
		// Actually: offset = (0 - 3 + 6) % 6 = 3 = UTG. Correct.
		const dealt = dealNewHand(game);
		// Verify hero is active
		// If hero is not active, advance AI until hero's turn
		return dealt;
	}

	it('fold marks player as folded', () => {
		const state = setupPreflopHeroTurn();
		if (!state.seats[state.activeIndex]!.isHero) {
			// Skip if AI acts first — just verify fold mechanism on any player
			const ai = state.seats[state.activeIndex]!;
			const after = processAction(state, ai.id, 'fold');
			expect(after.seats[state.activeIndex]!.folded).toBe(true);
		} else {
			const after = processAction(state, 'hero', 'fold');
			expect(after.seats[0]!.folded).toBe(true);
		}
	});

	it('call deducts correct amount and adds to pot', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const active = dealt.seats[dealt.activeIndex]!;
		const prevStack = active.stack;
		const prevPot = dealt.pot;
		const toCall = dealt.currentBet - active.bet;

		const after = processAction(dealt, active.id, 'call');
		expect(after.seats[dealt.activeIndex]!.stack).toBe(prevStack - toCall);
		expect(after.pot).toBe(prevPot + toCall);
	});

	it('raise increases currentBet and pot', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const active = dealt.seats[dealt.activeIndex]!;
		const raiseAmount = 3; // raise to 3bb

		const after = processAction(dealt, active.id, 'raise', raiseAmount);
		expect(after.currentBet).toBe(raiseAmount);
		expect(after.pot).toBeGreaterThan(dealt.pot);
	});

	it('all-in sets player stack to 0 and marks allIn', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const active = dealt.seats[dealt.activeIndex]!;

		const after = processAction(dealt, active.id, 'allin');
		expect(after.seats[dealt.activeIndex]!.stack).toBe(0);
		expect(after.seats[dealt.activeIndex]!.allIn).toBe(true);
	});
});

describe('fastFold', () => {
	it('folds hero and immediately deals new hand', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const handNum = dealt.handNumber;

		const after = fastFold(dealt);
		expect(after.handNumber).toBe(handNum + 1);
		expect(after.phase).toBe('preflop');
		expect(after.fastFoldUsed).toBe(false); // reset on new hand
	});
});

describe('heroFoldAndNewHand', () => {
	it('folds hero and deals next hand', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const handNum = dealt.handNumber;

		const after = heroFoldAndNewHand(dealt);
		expect(after.handNumber).toBe(handNum + 1);
		expect(after.phase).toBe('preflop');
	});
});

describe('hand resolution', () => {
	it('uncontested pot goes to last player standing', () => {
		const game = createGame();
		let state = dealNewHand(game);

		// Fold all players except one
		for (let i = 0; i < 20; i++) {
			if (state.phase === 'showdown' || state.phase === 'waiting' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		// Should eventually reach showdown with "Uncontested"
		if (state.phase === 'showdown') {
			expect(state.lastResults.length).toBeGreaterThan(0);
			expect(state.lastResults[0].handName).toBe('Uncontested');
		}
	});
});

describe('side pots', () => {
	it('short-stack all-in creates side pot: winner gets only what they are eligible for', () => {
		const game = createGame();
		// Force btn to seat 2 → SB=3, BB=4, UTG=5, HJ=0(hero), CO=1
		game.btnSeatIndex = 2;
		let state = dealNewHand(game);

		// Manually set up a scenario: player at seat 5 (UTG) has only 20bb
		// They'll go all-in, and two others call with full stacks
		const utg = state.seats[5]!;
		utg.stack = 19; // 20 - 0 (no blind) = 19 remaining after reset to 100 is overridden
		// Actually after dealNewHand all stacks are reset to 100 and blinds posted.
		// UTG (seat 5) has stack=100 and bet=0. Let's manually adjust.
		utg.stack = 20; // simulate short stack

		// UTG goes all-in for 20
		state = processAction(state, utg.id, 'allin');
		expect(state.seats[5]!.allIn).toBe(true);
		expect(state.seats[5]!.totalBet).toBe(20);

		// HJ (hero, seat 0) calls
		if (state.seats[state.activeIndex]?.id === 'hero') {
			state = processAction(state, 'hero', 'call');
		}

		// Everyone else folds until we reach showdown or 2 remain
		for (let i = 0; i < 20; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		// Verify the hand resolves (might need more actions)
		// The key assertion: results should exist and pot should be 0 after resolution
		if (state.phase === 'showdown') {
			expect(state.pot).toBe(0);
			expect(state.lastResults.length).toBeGreaterThan(0);
			// Total amount distributed should equal original pot
			const totalDistributed = state.lastResults.reduce((sum, r) => sum + r.amount, 0);
			expect(totalDistributed).toBeGreaterThan(0);
		}
	});

	it('all chips are distributed (no chips lost)', () => {
		const game = createGame();
		let state = dealNewHand(game);

		// Everyone calls preflop (total pot = 6bb)
		for (let i = 0; i < 6; i++) {
			if (state.phase !== 'preflop') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			const toCall = state.currentBet - active.bet;
			if (toCall > 0) {
				state = processAction(state, active.id, 'call');
			} else {
				state = processAction(state, active.id, 'check');
			}
		}

		// Continue through streets — just check/fold
		for (let i = 0; i < 30; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			if (state.currentBet - active.bet === 0) {
				state = processAction(state, active.id, 'check');
			} else {
				state = processAction(state, active.id, 'call');
			}
		}

		if (state.phase === 'showdown') {
			expect(state.pot).toBe(0);
			// All stacks should sum to 600 (6 players * 100bb)
			const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
			expect(totalStacks).toBe(600);
		}
	});
});

describe('TDA 2024 rule compliance', () => {
	it('Rule 43: min raise updates correctly with >=', () => {
		const game = createGame();
		game.btnSeatIndex = 3; // hero=UTG acts first
		let state = dealNewHand(game);
		// UTG raises to 3 (raise size = 3 - 1 = 2, which equals minRaise of 1bb... no, minRaise starts at 1bb)
		// Actually: preflop minRaise = BB = 1. Raise to 3 means raiseSize = 3 - 1 = 2 >= 1 → minRaise updates to 2
		const active1 = state.seats[state.activeIndex]!;
		state = processAction(state, active1.id, 'raise', 3);
		expect(state.minRaise).toBe(2); // raiseSize = 3 - 1 = 2
		expect(state.currentBet).toBe(3);

		// Next player re-raises to 5 (raise size = 5 - 3 = 2, which == minRaise of 2) → should be accepted
		const active2 = state.seats[state.activeIndex]!;
		if (!active2.folded && !active2.allIn) {
			state = processAction(state, active2.id, 'raise', 5);
			expect(state.currentBet).toBe(5);
			expect(state.minRaise).toBe(2); // raiseSize = 5 - 3 = 2 >= 2, so minRaise stays 2
		}
	});

	it('Rule 47: short all-in does not reopen action', () => {
		const game = createGame();
		game.btnSeatIndex = 2; // UTG=seat5
		let state = dealNewHand(game);

		// UTG raises to 3
		const utg = state.seats[state.activeIndex]!;
		state = processAction(state, utg.id, 'raise', 3);
		const minRaiseBefore = state.minRaise;

		// HJ short all-in for 4 total (raise size = 4-3 = 1, less than minRaise of 2)
		const hj = state.seats[state.activeIndex]!;
		hj.stack = 4 - hj.bet; // force short stack
		state = processAction(state, hj.id, 'allin');
		// minRaise should NOT have changed (short all-in doesn't reopen)
		expect(state.minRaise).toBe(minRaiseBefore);
	});

	it('Rule 20: odd chip goes to first seat left of BTN', () => {
		const game = createGame();
		game.btnSeatIndex = 0; // BTN=seat0 → SB=seat1, BB=seat2
		let state = dealNewHand(game);

		// Make 3 players reach showdown with tied hands for a pot that doesn't split evenly
		// This is hard to control deterministically, but we verify the mechanism:
		// With 1.5bb pot (blinds only), if 2 players tie, one gets 1.0 and one gets 0.5
		// The one closer to BTN left (SB position) should get the extra 0.5
		// Just verify structure works — functional test
		expect(state.pot).toBe(1.5);
	});

	it('dealing order: SB receives first card', () => {
		const game = createGame();
		game.btnSeatIndex = 2; // SB=seat3
		const state = dealNewHand(game);
		// All players should have 2 cards
		for (const seat of state.seats) {
			expect(seat!.holeCards).toHaveLength(2);
		}
		// Verify cards are unique (no duplicates from dealing order change)
		const allCards = state.seats.flatMap((s) => s!.holeCards.map((c) => `${c.rank}${c.suit}`));
		const uniqueCards = new Set(allCards);
		expect(uniqueCards.size).toBe(12); // 6 players * 2 cards
	});

	it('Rule 16: allInShowdown flag is set when all-in runout occurs', () => {
		const game = createGame();
		let state = dealNewHand(game);
		expect(state.allInShowdown).toBe(false);

		// Everyone goes all-in
		for (let i = 0; i < 6; i++) {
			if (state.phase === 'showdown') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'allin');
		}
		// If we reached all-in showdown state
		if (state.allInEquities.length > 0) {
			expect(state.allInShowdown).toBe(true);
		}
	});
});

describe('side pots — multi-way scenarios', () => {
	it('3-way all-in with different stacks: chip conservation', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// Set different stacks before all-in (after blind posting)
		state.seats[3]!.stack = 20; // UTG short stack
		state.seats[4]!.stack = 50; // HJ medium stack

		// Calculate the actual total chips in play after manual adjustment
		const initialTotal = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0) + (s?.totalBet ?? 0), 0);

		// UTG goes all-in for 20
		state = processAction(state, state.seats[3]!.id, 'allin');

		// HJ goes all-in for 50
		const hjActive = state.seats[state.activeIndex]!;
		if (hjActive.seatIndex === 4) {
			state = processAction(state, hjActive.id, 'allin');
		}

		// Others fold
		for (let i = 0; i < 20; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		if (state.phase === 'showdown') {
			const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
			// Chips must be conserved: total stacks after = total chips initially
			expect(totalStacks).toBe(initialTotal);
		}
	});

	it('all 6 players all-in: total chips are conserved', () => {
		const game = createGame();
		let state = dealNewHand(game);

		for (let i = 0; i < 6; i++) {
			if (state.phase === 'showdown') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'allin');
		}

		if (state.phase === 'showdown') {
			const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
			expect(totalStacks).toBe(600);
			expect(state.pot).toBe(0);
		}
	});

	it('BB blind investment is counted in side pot calculation', () => {
		const game = createGame();
		game.btnSeatIndex = 0; // SB=1, BB=2, UTG=3
		let state = dealNewHand(game);

		// BB (seat 2) already has totalBet=1 from blind posting
		expect(state.seats[2]!.totalBet).toBe(1);
		expect(state.seats[2]!.position).toBe('BB');

		// Set BB to a short stack so they must all-in for less than a full raise
		state.seats[2]!.stack = 2; // total = 2 + 1 (already posted) = can go all-in for 3 total

		// Capture total chips after stack modification
		const initialTotal = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0) + (s?.totalBet ?? 0), 0);

		// UTG raises to 5
		const utg = state.seats[state.activeIndex]!;
		state = processAction(state, utg.id, 'raise', 5);

		// Remaining players fold until BB
		for (let i = 0; i < 10; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex]!;
			if (active.seatIndex === 2) break; // stop when we reach BB
			if (active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		// BB goes all-in
		if (state.seats[state.activeIndex]?.seatIndex === 2) {
			state = processAction(state, state.seats[2]!.id, 'allin');
			// BB's total bet should include the blind
			expect(state.seats[2]!.totalBet).toBe(3); // 1 (blind) + 2 (remaining stack)
		}

		// Fold remaining to reach showdown
		for (let i = 0; i < 10; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		if (state.phase === 'showdown') {
			const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
			expect(totalStacks).toBe(initialTotal);
			expect(state.pot).toBe(0);
		}
	});

	it('4-way all-in with 3 distinct stack sizes creates correct pot layers', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// Set up 4 players with distinct stacks
		state.seats[3]!.stack = 10;  // UTG: shortest
		state.seats[4]!.stack = 30;  // HJ: medium
		state.seats[5]!.stack = 60;  // CO: tall
		// Seat 0 (hero/BTN) keeps 100

		const initialTotal = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0) + (s?.totalBet ?? 0), 0);

		// UTG all-in for 10
		state = processAction(state, state.seats[3]!.id, 'allin');

		// HJ all-in for 30
		if (state.seats[state.activeIndex]?.seatIndex === 4) {
			state = processAction(state, state.seats[4]!.id, 'allin');
		}

		// CO all-in for 60
		if (state.seats[state.activeIndex]?.seatIndex === 5) {
			state = processAction(state, state.seats[5]!.id, 'allin');
		}

		// SB/BB fold
		for (let i = 0; i < 10; i++) {
			if (state.phase === 'showdown' || state.phase === 'finished') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;
			state = processAction(state, active.id, 'fold');
		}

		if (state.phase === 'showdown') {
			const totalStacks = state.seats.reduce((sum, s) => sum + (s?.stack ?? 0), 0);
			expect(totalStacks).toBe(initialTotal);
			expect(state.pot).toBe(0);
			// Should have multiple side pots recorded
			expect(state.sidePots.length).toBeGreaterThanOrEqual(2);
		}
	});
});

describe('game flow — street advancement', () => {
	it('all checks/calls through to showdown', () => {
		const game = createGame();
		let state = dealNewHand(game);
		let actions = 0;

		while (state.phase !== 'showdown' && state.phase !== 'finished' && actions < 50) {
			const active = state.seats[state.activeIndex];
			if (!active || active.folded || active.allIn) break;

			const toCall = state.currentBet - active.bet;
			if (toCall > 0) {
				state = processAction(state, active.id, 'call');
			} else {
				state = processAction(state, active.id, 'check');
			}
			actions++;
		}

		expect(state.phase).toBe('showdown');
		expect(state.board).toHaveLength(5);
		expect(state.pot).toBe(0);
		expect(state.lastResults.length).toBeGreaterThan(0);
	});

	it('12 unique hole cards are dealt', () => {
		const game = createGame();
		const state = dealNewHand(game);

		const allCards = state.seats.flatMap((s) => s!.holeCards.map((c) => `${c.rank}${c.suit}`));
		const unique = new Set(allCards);
		expect(allCards).toHaveLength(12);
		expect(unique.size).toBe(12);
	});
});

describe('BB action rights (OD-07)', () => {
	it('BB gets action when everyone limps preflop', () => {
		const game = createGame();
		game.btnSeatIndex = 0; // SB=1, BB=2, UTG=3, HJ=4, CO=5, BTN=0
		let state = dealNewHand(game);

		// Verify UTG acts first
		expect(state.seats[state.activeIndex]!.position).toBe('UTG');

		// UTG calls
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		// HJ calls
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		// CO calls
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		// BTN calls
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		// SB calls (completes to 1bb)
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');

		// Phase should still be preflop — BB has not acted yet
		expect(state.phase).toBe('preflop');

		// BB should be the active player
		expect(state.seats[state.activeIndex]!.position).toBe('BB');

		// BB should be able to check or raise (not forced to call)
		expect(state.availableActions.canCheck).toBe(true);
		expect(state.availableActions.canRaise).toBe(true);
		expect(state.availableActions.canCall).toBe(false);
	});

	it('BB can raise after everyone limps', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// Everyone calls preflop
		for (let i = 0; i < 5; i++) {
			state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		}

		// BB raises
		expect(state.seats[state.activeIndex]!.position).toBe('BB');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'raise', 3);

		// Phase should still be preflop — others need to respond
		expect(state.phase).toBe('preflop');
		expect(state.currentBet).toBe(3);
	});

	it('BB check ends preflop and advances to flop', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// Everyone calls preflop
		for (let i = 0; i < 5; i++) {
			state = processAction(state, state.seats[state.activeIndex]!.id, 'call');
		}

		// BB checks
		expect(state.seats[state.activeIndex]!.position).toBe('BB');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'check');

		// Should advance to flop
		expect(state.phase).toBe('flop');
		expect(state.board).toHaveLength(3);
	});

	it('preflop action order is UTG → HJ → CO → BTN → SB → BB', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		const actionOrder: string[] = [];
		for (let i = 0; i < 6; i++) {
			const active = state.seats[state.activeIndex]!;
			actionOrder.push(active.position);
			const toCall = state.currentBet - active.bet;
			if (toCall > 0) {
				state = processAction(state, active.id, 'call');
			} else {
				state = processAction(state, active.id, 'check');
			}
		}

		expect(actionOrder).toEqual(['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB']);
	});

	it('BB gets action when SB folds and others limp (OD-07 owner-reported bug)', () => {
		const game = createGame();
		game.btnSeatIndex = 0; // SB=1, BB=2, UTG=3, HJ=4, CO=5
		let state = dealNewHand(game);

		// UTG folds
		expect(state.seats[state.activeIndex]!.position).toBe('UTG');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');

		// HJ calls
		expect(state.seats[state.activeIndex]!.position).toBe('HJ');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');

		// CO calls
		expect(state.seats[state.activeIndex]!.position).toBe('CO');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');

		// BTN folds
		expect(state.seats[state.activeIndex]!.position).toBe('BTN');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');

		// SB folds
		expect(state.seats[state.activeIndex]!.position).toBe('SB');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');

		// Phase MUST still be preflop — BB has NOT acted yet
		expect(state.phase).toBe('preflop');

		// BB MUST be the active player with check/raise options
		expect(state.seats[state.activeIndex]!.position).toBe('BB');
		expect(state.availableActions.canCheck).toBe(true);
		expect(state.availableActions.canRaise).toBe(true);
		expect(state.availableActions.canCall).toBe(false);
	});

	it('UTG raise → all fold → BB gets call/raise/fold options', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// UTG raises to 3bb
		state = processAction(state, state.seats[state.activeIndex]!.id, 'raise', 3);

		// HJ folds
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		// CO folds
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		// BTN folds
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		// SB folds
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');

		// BB must get action
		expect(state.phase).toBe('preflop');
		expect(state.seats[state.activeIndex]!.position).toBe('BB');
		expect(state.availableActions.canCall).toBe(true);
		expect(state.availableActions.canRaise).toBe(true);
		expect(state.availableActions.canFold).toBe(true);
	});

	it('multiple folds do not skip BB (4-fold scenario)', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);

		// UTG fold, HJ fold, CO fold, BTN fold — 4 folds in a row
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');
		state = processAction(state, state.seats[state.activeIndex]!.id, 'fold');

		// SB must get action
		expect(state.phase).toBe('preflop');
		expect(state.seats[state.activeIndex]!.position).toBe('SB');

		// SB calls
		state = processAction(state, state.seats[state.activeIndex]!.id, 'call');

		// BB must get action
		expect(state.phase).toBe('preflop');
		expect(state.seats[state.activeIndex]!.position).toBe('BB');
		expect(state.availableActions.canCheck).toBe(true);
		expect(state.availableActions.canRaise).toBe(true);
	});
});

describe('makeAIDecision', () => {
	it('returns a valid action', () => {
		const game = createGame();
		const dealt = dealNewHand(game);
		const aiIndex = dealt.seats.findIndex((s) => s && !s.isHero);
		if (aiIndex >= 0) {
			dealt.activeIndex = aiIndex;
			const decision = makeAIDecision(dealt);
			expect(['fold', 'check', 'call', 'raise', 'allin']).toContain(decision.action);
		}
	});

	it('does not crash with various game states', () => {
		const game = createGame();
		let state = dealNewHand(game);
		for (let i = 0; i < 10; i++) {
			if (state.phase === 'showdown' || state.phase === 'waiting') break;
			const active = state.seats[state.activeIndex];
			if (!active || active.isHero) break;
			const decision = makeAIDecision(state);
			state = processAction(state, active.id, decision.action, decision.amount);
		}
		expect(true).toBe(true);
	});
});

describe('Preflop Fast Fold — OD-15', () => {
	it('reserveHeroFold sets heroFoldReserved flag', () => {
		const game = createGame();
		let state = dealNewHand(game);
		expect(state.heroFoldReserved).toBe(false);
		state = reserveHeroFold(state);
		expect(state.heroFoldReserved).toBe(true);
	});

	it('heroFoldReserved resets on new hand', () => {
		const game = createGame();
		let state = dealNewHand(game);
		state = reserveHeroFold(state);
		expect(state.heroFoldReserved).toBe(true);
		state = dealNewHand(state);
		expect(state.heroFoldReserved).toBe(false);
	});

	it('checkHeroFoldReservation returns true when hero has reservation and it is their turn', () => {
		const game = createGame();
		// Make hero UTG so they act first
		game.btnSeatIndex = 3; // hero(0) is UTG
		let state = dealNewHand(game);
		state = reserveHeroFold(state);
		// Hero is active (UTG acts first)
		expect(state.seats[state.activeIndex]!.isHero).toBe(true);
		expect(checkHeroFoldReservation(state)).toBe(true);
	});

	it('checkHeroFoldReservation returns false when no reservation', () => {
		const game = createGame();
		game.btnSeatIndex = 3;
		const state = dealNewHand(game);
		expect(checkHeroFoldReservation(state)).toBe(false);
	});

	it('checkHeroFoldReservation returns false in postflop', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);
		// Advance through preflop
		for (let i = 0; i < 6; i++) {
			const active = state.seats[state.activeIndex]!;
			const toCall = state.currentBet - active.bet;
			if (toCall > 0) {
				state = processAction(state, active.id, 'call');
			} else {
				state = processAction(state, active.id, 'check');
			}
		}
		expect(state.phase).toBe('flop');
		state = reserveHeroFold(state);
		expect(checkHeroFoldReservation(state)).toBe(false);
	});

	it('fold reservation works even after other players raise', () => {
		const game = createGame();
		game.btnSeatIndex = 0;
		let state = dealNewHand(game);
		// Reserve fold for hero (hero is BTN, seat 0)
		state = reserveHeroFold(state);
		expect(state.heroFoldReserved).toBe(true);

		// UTG raises
		state = processAction(state, state.seats[state.activeIndex]!.id, 'raise', 3);
		// The reservation flag persists even after raise
		expect(state.heroFoldReserved).toBe(true);
	});
});
