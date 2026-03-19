# Scenario: Showdown

## ID: SC-SHOWDOWN-01

## Description
Hand reaches showdown with 2+ players. Winner is determined by hand evaluation. Pot is distributed.

## Preconditions
- At least 2 players reach the river without folding
- Community board has 5 cards

## Steps
1. River card is dealt
2. Final betting round completes
3. Phase transitions to 'showdown'
4. All remaining players' hole cards are revealed
5. Best 5-card hand is determined from 7 cards
6. Winner receives the pot
7. In case of tie, pot is split equally
8. Result overlay shows winner, hand name, and amount won
9. After 1.8 seconds, next hand begins automatically

## Evaluation Criteria
- Are all 10 hand ranks evaluated correctly?
- Is the Ace-low straight (A-2-3-4-5) handled?
- Are kickers compared correctly for ties?
- Are split pots calculated correctly for ties?
- Are side pots handled for multi-way all-ins?
- Is the showdown display clear and readable?
- Does the user understand why they won/lost?
- Is the 1.8s display time sufficient to read the result?

## Edge Cases
- Royal Flush vs Straight Flush comparison
- Full House tiebreaker (trips rank, then pair rank)
- Ace-high flush vs King-high flush kicker
- 3-way tie on board pair
- All-in with different stack sizes (side pot)

## Persona Relevance
- **P-ELITE-01**: Will verify hand evaluation correctness rigorously
- **P-MID-LIVE-01**: Will verify dealer procedures (burn/deal)
- **P-BEGINNER-01**: Needs to understand the result display
