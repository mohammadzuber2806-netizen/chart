# Lobby Chat

Temporary group chat. Up to 50 people per group. Messages are never saved.

## Run on your computer
1. Install Node.js (version 18 or newer) from https://nodejs.org
2. Open a terminal in this folder and run `npm install`
3. Start it with a password of your choice:
   - Mac/Linux: `ADMIN_PASSWORD=yourpassword npm start`
   - Windows PowerShell: `$env:ADMIN_PASSWORD="yourpassword"; npm start`
4. Chat: http://localhost:3000   Set topic: http://localhost:3000/admin.html

## Put it online
GitHub stores the code but cannot run it (GitHub Pages only serves static files).
Use a Node host. With Render:
1. Upload these files to a GitHub repository.
2. At https://render.com choose New, then Blueprint, and select the repository.
3. Enter an ADMIN_PASSWORD when asked, then deploy.
4. Share the address Render gives you. Set the topic at that address + /admin.html

Run only one instance, because groups are kept in memory. A restart clears all groups and resets the topic.

## Change the group size
Edit `GROUP_SIZE` in server.js (and the "up to 50" line in public/index.html).
