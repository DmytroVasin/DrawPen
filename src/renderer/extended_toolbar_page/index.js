import React from 'react';
import { createRoot } from 'react-dom/client';
import Application from './components/Application';

console.log('[DRAWPEN]: Extended toolbar page loading...');

const root = createRoot(document.getElementById('root'));

window.electronAPI.invokeGetSettings().then((settings) => {
  console.log('[DRAWPEN]: Extended toolbar page settings: ', settings);

  root.render(
    <Application {...settings} />
  );
})
