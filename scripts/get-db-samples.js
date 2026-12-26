async function getSamples() {
  console.log('Logging in as admin@company.com...');
  const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 'admin@company.com',
      password: 'Password123'
    })
  });
  
  const loginJson = await loginRes.json();
  const token = loginJson.data.accessToken;

  console.log('Fetching products list...');
  const prodRes = await fetch('http://localhost:3000/api/v1/products', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const prodJson = await prodRes.json();
  console.log('Products:', prodJson.data?.slice(0, 3).map(p => ({ id: p.id, name: p.name, sku: p.sku })));

  console.log('Fetching customers list...');
  const custRes = await fetch('http://localhost:3000/api/v1/customers', {
    headers: { 'Authorization': `Bearer ${token}` }
  });
  const custJson = await custRes.json();
  console.log('Customers:', custJson.data?.slice(0, 3).map(c => ({ id: c.id, businessName: c.businessName })));
}

getSamples().catch(console.error);
