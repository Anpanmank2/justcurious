# Scenario: Mobile Stress Test

## ID: SC-MOBILE-01

## Description
User plays the game exclusively on a mobile device under various conditions.

## Preconditions
- Mobile browser (Safari iOS / Chrome Android)
- Various screen sizes (iPhone SE to iPad)
- Variable network conditions

## Steps
1. Load the app on mobile
2. Navigate from lobby to table
3. Play hands using touch controls
4. Use the raise slider with thumb
5. Use Fast Fold during opponent's turn
6. Check stats and ranking pages
7. Play for extended session (30+ minutes)
8. Test with device rotation
9. Test with notifications/interruptions

## Evaluation Criteria
- Are touch targets >= 44px minimum?
- Does the raise slider work smoothly on touch?
- Are cards readable on small screens?
- Is safe area (notch/home indicator) handled?
- Does the layout work in both orientations?
- Is there scroll bounce or viewport issues?
- Does memory usage grow over long sessions?
- Are animations smooth (60fps)?

## Current Status: PARTIALLY TESTABLE
- Can evaluate responsive CSS via code inspection
- Cannot do actual device testing in this environment
- Safe area handling is present (env(safe-area-inset-bottom))
- Touch target sizes need verification
