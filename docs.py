import hmac, hashlib, requests

BASE_URL = "http://127.0.0.1:8000/api/v1"
EMAIL = "awagh3120@gmail.com"
PASSWORD = "Ajay@1234"
RAZORPAY_SECRET = "r6ZtX6r4ylI2q7mQHyOA9Lfj"  # from your .env, e.g. r6Ztx6r4yI12q7mQHy0A9Lfj

# 1. Login
print("--- Logging in ---")
r = requests.post(f"{BASE_URL}/auth/login/", json={"email": EMAIL, "password": PASSWORD})
print(f"Status: {r.status_code}")
print(f"Body: {r.text[:500]}")
if r.status_code != 200:
    exit(1)

token = r.json()["access"]
headers = {"Authorization": f"Bearer {token}"}

# 2. Initiate payment
print("\n--- Initiating payment ---")
r = requests.post(f"{BASE_URL}/payments/first-initiate/", headers=headers)
print(f"Status: {r.status_code}")
print(f"Body: {r.text[:500]}")
if r.status_code != 200:
    exit(1)

order_id = r.json()["order_id"]
print(f"Order ID: {order_id}")

# 3. Generate signature
print("\n--- Generating signature ---")
fake_payment_id = "pay_TEST12345"
msg = f"{order_id}|{fake_payment_id}".encode()
sig = hmac.new(RAZORPAY_SECRET.encode(), msg, hashlib.sha256).hexdigest()
print(f"Signature: {sig}")

# 4. Verify
print("\n--- Verifying payment ---")
r = requests.post(
    f"{BASE_URL}/payments/first-verify/",
    headers=headers,
    json={
        "razorpay_order_id": order_id,
        "razorpay_payment_id": fake_payment_id,
        "razorpay_signature": sig,
    },
)
print(f"Status: {r.status_code}")
print(f"Body: {r.text[:500]}")