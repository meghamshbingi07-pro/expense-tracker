$baseUrl = "http://localhost:8080/api"

# Signup demo user
Write-Host "Creating demo user..."
$signupBody = ConvertTo-Json @{name="Priya Student"; email="demo@example.com"; password="demo"}
$signupResponse = Invoke-RestMethod -Uri "$baseUrl/auth/signup" -Method POST -Body $signupBody -ContentType "application/json"
$token = $signupResponse.token

Write-Host "✓ User created"

# Helper function
function Add-Item {
    param($endpoint, $body, $description)
    $jsonBody = ConvertTo-Json $body
    Invoke-RestMethod -Uri "$baseUrl/$endpoint" -Method POST -Body $jsonBody -Headers @{Authorization="Bearer $token"} -ContentType "application/json" | Out-Null
    Write-Host "✓ $description"
}

# Add expenses
Write-Host "Adding expenses..."
Add-Item "expenses" @{amount=5000; category="Rent"; description="Hostel monthly rent"; date="2026-03-17"; paymentMethod="BANK_TRANSFER"; tag="fixed"} "Rent"
Add-Item "expenses" @{amount=120; category="Food"; description="Hostel breakfast"; date="2026-03-15"; paymentMethod="CASH"; tag="daily"} "Breakfast"
Add-Item "expenses" @{amount=200; category="Food"; description="College lunch"; date="2026-03-16"; paymentMethod="UPI"; tag="daily"} "Lunch"
Add-Item "expenses" @{amount=85; category="Food"; description="Coffee"; date="2026-03-14"; paymentMethod="CASH"; tag="daily"} "Coffee"
Add-Item "expenses" @{amount=1500; category="Education"; description="Textbooks"; date="2026-03-09"; paymentMethod="CARD"; tag="study"} "Textbooks"
Add-Item "expenses" @{amount=350; category="Education"; description="Notes"; date="2026-03-12"; paymentMethod="CASH"; tag="study"} "Notes"
Add-Item "expenses" @{amount=400; category="Transport"; description="Bus pass"; date="2026-03-17"; paymentMethod="CASH"; tag="fixed"} "Bus pass"
Add-Item "expenses" @{amount=150; category="Transport"; description="Auto rides"; date="2026-03-13"; paymentMethod="CASH"; tag="travel"} "Auto rides"
Add-Item "expenses" @{amount=199; category="Phone & Data"; description="Mobile recharge"; date="2026-03-11"; paymentMethod="UPI"; tag="fixed"} "Mobile"
Add-Item "expenses" @{amount=500; category="Entertainment"; description="Movie"; date="2026-03-08"; paymentMethod="CARD"; tag="fun"} "Movie"
Add-Item "expenses" @{amount=499; category="Entertainment"; description="Gaming"; date="2026-03-10"; paymentMethod="UPI"; tag="subscription"} "Gaming"
Add-Item "expenses" @{amount=250; category="Personal Care"; description="Laundry"; date="2026-03-07"; paymentMethod="CASH"; tag="monthly"} "Laundry"

# Add incomes
Write-Host "Adding incomes..."
Add-Item "incomes" @{amount=15000; source="College Scholarship"; date="2026-03-01"} "Scholarship"
Add-Item "incomes" @{amount=8000; source="Parents"; date="2026-03-02"} "Parents"
Add-Item "incomes" @{amount=6000; source="Summer Internship"; date="2026-03-14"} "Internship"

# Add budgets
Write-Host "Adding budgets..."
Add-Item "budgets" @{category="Food"; limitAmount=6000; month="2026-03"} "Food budget"
Add-Item "budgets" @{category="Education"; limitAmount=3000; month="2026-03"} "Education budget"
Add-Item "budgets" @{category="Entertainment"; limitAmount=2000; month="2026-03"} "Entertainment budget"
Add-Item "budgets" @{category="Transport"; limitAmount=1500; month="2026-03"} "Transport budget"

# Add goals
Write-Host "Adding goals..."
Add-Item "goals" @{goalName="Emergency Fund"; targetAmount=25000; savedAmount=8500; deadline="2026-09-17"} "Emergency Fund"
Add-Item "goals" @{goalName="New Laptop"; targetAmount=80000; savedAmount=22000; deadline="2027-03-17"} "New Laptop"
Add-Item "goals" @{goalName="Summer Trip"; targetAmount=15000; savedAmount=6000; deadline="2026-07-17"} "Summer Trip"
Add-Item "goals" @{goalName="Certification"; targetAmount=12000; savedAmount=5000; deadline="2026-06-17"} "Certification"

Write-Host "`n✅ Sample data seeded!"
Write-Host "Login: demo@example.com / demo"
