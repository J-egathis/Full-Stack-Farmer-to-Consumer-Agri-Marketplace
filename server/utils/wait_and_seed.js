const url = 'https://full-stack-farmer-to-consumer-agri-ba6x.onrender.com/api/products/seed-render';

async function run() {
  for (let i = 0; i < 20; i++) {
    try {
      console.log(`[Attempt ${i + 1}] Fetching seeding endpoint...`);
      const response = await fetch(url);
      const data = await response.json();
      console.log('Status Code:', response.status);
      console.log('Response:', JSON.stringify(data));
      if (response.status === 200 && data.success) {
        console.log('SUCCESS! Database seeded successfully on Render.');
        break;
      }
    } catch (err) {
      console.error('Error:', err.message);
    }
    // Wait 25 seconds
    await new Promise(resolve => setTimeout(resolve, 25000));
  }
}

run();
