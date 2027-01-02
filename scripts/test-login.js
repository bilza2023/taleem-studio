const email = 'bilal@taleem.help';
const password = 'bils32611';

async function call(module, method, data = {}, token = '') {
  const response = await fetch('http://localhost:5173/api/server', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-token': token
    },
    body: JSON.stringify({ module, method, data })
  });

  const result = await response.json();
  if (!response.ok) throw new Error(result.error);
  return result;
}

const token = await call('public.auth', 'adminLogin', { email, password });
const profile = await call('super.account', 'getProfile', {}, token);

console.log('Login successful:', profile);