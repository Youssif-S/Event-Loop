const API = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:4000/api') + '/auth';

export async function postJson(url, body, token) {
  // Sanitize URL
  url = String(url).trim();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body)
    });
    const text = await res.text();
    try {
      return { status: res.status, body: JSON.parse(text) };
    } catch (e) {
      return { status: res.status, body: text };
    }
  } catch (err) {
    return { status: 0, body: { message: err.message || 'Network error' } };
  }
}

export async function getJson(url, token) {
  // Sanitize URL
  url = String(url).trim();
  const headers = {};
  if (token) headers['Authorization'] = 'Bearer ' + token;
  
  try {
    const res = await fetch(url, { headers });
    const text = await res.text();
    try {
      return { status: res.status, body: JSON.parse(text) };
    } catch (e) {
      return { status: res.status, body: text };
    }
  } catch (err) {
    return { status: 0, body: { message: err.message || 'Network error' } };
  }
}

export async function patchJson(url, body, token) {
  // Sanitize URL
  url = String(url).trim();
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = 'Bearer ' + token;
  
  try {
    const res = await fetch(url, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body)
    });
    const text = await res.text();
    try {
      return { status: res.status, body: JSON.parse(text) };
    } catch (e) {
      return { status: res.status, body: text };
    }
  } catch (err) {
    return { status: 0, body: { message: err.message || 'Network error' } };
  }
}

export async function deleteJson(url, token) {
  // Sanitize URL
  url = String(url).trim();
  const headers = {};
  if (token) headers['Authorization'] = 'Bearer ' + token;
  
  try {
    const res = await fetch(url, {
      method: 'DELETE',
      headers
    });
    const text = await res.text();
    try {
      return { status: res.status, body: JSON.parse(text) };
    } catch (e) {
      return { status: res.status, body: text };
    }
  } catch (err) {
    return { status: 0, body: { message: err.message || 'Network error' } };
  }
}

export { API };