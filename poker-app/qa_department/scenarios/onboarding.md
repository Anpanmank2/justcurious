# Scenario: Onboarding

## ID: SC-ONBOARD-01

## Description
First-time user opens the app and attempts to play their first hand of poker.

## Preconditions
- User has never used the app before
- No account or login required (current implementation)

## Steps
1. User navigates to the root URL
2. User reads the lobby page
3. User clicks "ゲームを始める" (Start Game)
4. User arrives at the table page
5. Game auto-deals the first hand
6. User sees their hole cards
7. User must make a decision (fold/check/call/raise)
8. User completes the hand (to showdown or fold)
9. Next hand begins automatically

## Expected Outcomes
- User understands the game format within 30 seconds
- User can identify their cards, position, and available actions
- User successfully completes at least one hand
- User understands what happened at showdown (who won and why)

## Evaluation Criteria
- Is there any tutorial or help text?
- Are poker terms explained?
- Is the bb unit explained?
- Is the flow intuitive for a non-poker player?
- Can the user recover from confusion?

## Persona Relevance
- **P-BEGINNER-01**: Primary evaluator. This scenario tests their entire first experience.
- **P-MOBILE-STRESS-01**: Evaluates mobile onboarding specifically.
