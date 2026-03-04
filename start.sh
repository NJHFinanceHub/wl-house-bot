#!/bin/bash
# Start Mr. House bot in a tmux session
# Called by ~/.bashrc on WSL startup

SESSION="mr-house"
BOT_DIR="/home/njh/gt/wl-house-bot"

# Already running? Skip.
if tmux has-session -t "$SESSION" 2>/dev/null; then
  exit 0
fi

tmux new-session -d -s "$SESSION" -c "$BOT_DIR" "node dist/index.js"
