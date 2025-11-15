import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import started from 'electron-squirrel-startup';

import { ipcMain } from "electron";


// Load backend test module safely using absolute dev path
// const testBackend = require(path.join(process.cwd(), "backend/test.js"));
const quickXplain = require(path.join(process.cwd(), "backend/quickxplain.js"));

ipcMain.handle("run-unsat", async (_event, reqList) => {
  try {
    console.log("Received formulas:", reqList);

    const result = await quickXplain(reqList);

    return {
      success: true,
      data: result
    };
  } catch (err) {
    console.error("UNSAT error:", err);
    return { success: false, error: String(err) };
  }
});


// // Register IPC handler for testing
// ipcMain.handle("test-backend", async (_event, reqList) => {
//   try {
//     const result = testBackend(reqList);
//     return { success: true, data: result };
//   } catch (err) {
//     return { success: false, error: String(err) };
//   }
// });

// Handle creating/removing shortcuts on Windows when installing/uninstalling.
if (started) {
  app.quit();
}

const createWindow = () => {
  // Create the browser window.
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
    },
  });

  // and load the index.html of the app.
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(
      path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`),
    );
  }

  // Open the DevTools.
  mainWindow.webContents.openDevTools();
};

// This method will be called when Electron has finished
// initialization and is ready to create browser windows.
// Some APIs can only be used after this event occurs.
app.on('ready', createWindow);

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  // On OS X it's common to re-create a window in the app when the
  // dock icon is clicked and there are no other windows open.
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and import them here.
