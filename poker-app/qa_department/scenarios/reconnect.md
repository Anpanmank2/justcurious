# Scenario: Reconnect

## ID: SC-RECONNECT-01

## Description
User's connection is interrupted mid-hand and they attempt to rejoin.

## Current Status: NOT APPLICABLE
This scenario is **blocked** — the application is entirely client-side with no server, no WebSocket connection, and no persistent state. There is no "connection" to lose or restore.

## Evaluation Notes
- If the user refreshes the browser, all game state is lost
- There is no save/resume functionality
- This is a fundamental limitation of the current architecture
- For a production Fast Fold poker app, reconnection support would be critical
