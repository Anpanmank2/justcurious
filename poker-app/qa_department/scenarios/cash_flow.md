# Scenario: Cash Game Flow

## ID: SC-CASH-01

## Description
User sits at a cash game table, plays multiple hands, and their stack persists across hands.

## Preconditions
- Cash game table available
- User has a bankroll/stack

## Steps
1. User navigates to /table
2. User clicks "ゲームを開始" to start playing
3. First hand is dealt with 100bb stack
4. User plays multiple hands
5. Stack should reflect wins/losses across hands
6. User can leave the table at any time
7. User's session stats update

## Current Status: PARTIALLY APPLICABLE
The current implementation deals hands and allows play, but resets ALL stacks to 100bb every hand. This is by design for Fast Fold format but creates issues:
- No meaningful stack accumulation
- Win rate tracking is disconnected from actual gameplay
- Stats page shows mock data, not real session data

## Evaluation Criteria
- Does the stack persist across hands? (Currently: NO — by design)
- Is the 100bb reset clearly communicated to the user?
- Do stats reflect actual gameplay? (Currently: NO — mock data)
- Can the user leave mid-hand? (No explicit leave button)
