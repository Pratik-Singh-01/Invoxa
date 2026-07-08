import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Safe Response.prototype.json monkey-patch to prevent crashes on 204, empty, or HTML bodies
const nativeJson = Response.prototype.json;
Response.prototype.json = async function() {
  if (this.status === 204) {
    return { success: true, data: null };
  }
  const contentType = this.headers.get('content-type');
  if (contentType && !contentType.includes('application/json')) {
    const text = await this.text();
    return { success: false, message: text || 'Server returned non-JSON response', data: null };
  }
  try {
    return await nativeJson.call(this);
  } catch (error) {
    return { success: false, message: 'Invalid JSON response', data: null };
  }
};

// Safe global fetch wrapper to handle 401/403 and catch network errors
const nativeFetch = window.fetch;
window.fetch = async function(...args) {
  try {
    const response = await nativeFetch(...args);
    if (response.status === 401) {
      localStorage.removeItem('invoxa_user');
      localStorage.removeItem('invoxa_access_token');
      localStorage.removeItem('invoxa_refresh_token');
      window.location.href = '/login';
    }
    return response;
  } catch (error: any) {
    return new Response(JSON.stringify({
      success: false,
      message: error.message || 'Network connectivity error'
    }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
};

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
