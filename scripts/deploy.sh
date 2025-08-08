#!/bin/bash
#
# Deploy the built slot machine UI to a Raspberry Pi over SSH.
#
# Usage:
#   ./scripts/deploy.sh pi@192.168.xx.yy
#
# The script builds the project locally and then copies the contents
# of the `dist` directory to `/home/pi/slot_ui/` on the remote device
# using scp.  You may need to accept the host key the first time
# you connect.  Ensure that you have passwordless SSH set up or be
# prepared to enter your password when prompted.

set -euo pipefail

TARGET="$1"

if [ -z "${TARGET:-}" ]; then
  echo "Usage: $0 pi@<IP address>"
  exit 1
fi

echo "Building project..."
npm run build

echo "Copying files to $TARGET:/home/pi/slot_ui/ ..."
scp -r dist/* "$TARGET":/home/pi/slot_ui/

echo "Deployment complete.  Ensure that Chromium is configured to load the UI from file:///home/pi/slot_ui/index.html."