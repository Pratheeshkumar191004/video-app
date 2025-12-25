import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import io from 'socket.io-client';

const socket = io('http://localhost:5001');

window.socket = socket; // for easy access in dev

ReactDOM.createRoot(document.getElementById('root')).render(
    <App socket={socket} />
);
