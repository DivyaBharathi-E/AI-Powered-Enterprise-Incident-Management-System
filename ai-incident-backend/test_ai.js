async function testAI() {
  const email = "test_" + Date.now() + "@test.com";
  const password = "password";

  try {
    // 1. Register
    await fetch("http://localhost:5000/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Tester", email, password, role: "admin" })
    });
    console.log("Registration successful.");

    // 2. Login
    const loginRes = await fetch("http://localhost:5000/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });
    const loginData = await loginRes.json();
    const token = loginData.token;
    console.log("Login successful.");

    // 3. Submit incident
    console.log("Submitting incident: 'payment api is down'...");
    const incidentRes = await fetch("http://localhost:5000/incidents", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}` 
      },
      body: JSON.stringify({ 
        title: "payment api is down", 
        description: "All payment transactions are failing with 500 errors." 
      })
    });

    const data = await incidentRes.json();
    console.log("Response Received:");
    console.log(JSON.stringify(data, null, 2));

  } catch (error) {
    console.error("Test failed:", error.message);
  }
}

testAI();
