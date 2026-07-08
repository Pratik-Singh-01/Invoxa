async function testSearch() {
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

  console.log('Sending search request for query "INV"...');
  const searchRes = await fetch('http://localhost:3000/api/v1/search?q=INV', {
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });

  console.log(`Status: ${searchRes.status}`);
  const searchJson = await searchRes.json();
  console.log('Search Results:', JSON.stringify(searchJson, null, 2));
}

testSearch().catch(console.error);
