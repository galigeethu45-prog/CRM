# 🚀 Quick Login Test - Copy & Paste Ready

## Test Credentials (All Working ✅)

```
Username: admin          Password: admin123456
Username: HR            Password: HR123456
Username: Luffy         Password: Luffy123456
Username: zoro          Password: zoro123456
```

---

## Test 1: Web UI Login (Easiest)

1. Open: `http://localhost:5173` (or your AWS URL)
2. Click Login
3. Enter: `admin`
4. Password: `admin123456`
5. Click "Sign In"
6. ✅ Should see dashboard

---

## Test 2: Quick API Test (cURL)

Copy & paste in terminal:

```bash
curl -X POST http://127.0.0.1:8000/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123456"}'
```

Expected response:
```json
{
  "access": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "refresh": "eyJ0eXAiOiJKV1QiLCJhbGc...",
  "user": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "ADMIN"
  }
}
```

---

## Test 3: Python Test Script

Create file `test_login.py`:

```python
import requests

url = "http://127.0.0.1:8000/api/v1/login/"

users = [
    ("admin", "admin123456"),
    ("HR", "HR123456"),
    ("Luffy", "Luffy123456"),
    ("zoro", "zoro123456"),
]

for username, password in users:
    r = requests.post(url, json={"username": username, "password": password})
    
    if r.status_code == 200:
        print(f"✓ {username:10} - Login successful!")
        data = r.json()
        print(f"  Role: {data['user']['role']}")
        print(f"  Token: {data['access'][:30]}...")
    else:
        print(f"✗ {username:10} - Login failed: {r.status_code}")
        print(f"  {r.json()}")
    print()
```

Run: `python test_login.py`

---

## Test 4: Postman Collection

### Request 1: Admin Login
```
Method: POST
URL: http://127.0.0.1:8000/api/v1/login/

Headers:
Content-Type: application/json

Body (JSON):
{
  "username": "admin",
  "password": "admin123456"
}
```

### Request 2: Use Token to Get Profile
```
Method: GET
URL: http://127.0.0.1:8000/api/v1/profile/

Headers:
Authorization: Bearer <paste_access_token_here>
```

---

## Test 5: Verify All Users

```bash
# Terminal test
python manage.py shell
```

```python
from django.contrib.auth import authenticate
tests = [
    ("admin", "admin123456"),
    ("HR", "HR123456"),
    ("Luffy", "Luffy123456"),
    ("zoro", "zoro123456"),
]
for u, p in tests:
    auth = authenticate(username=u, password=p)
    print(f"{'✓' if auth else '✗'} {u:10} : {'PASS' if auth else 'FAIL'}")
```

Expected output:
```
✓ admin      : PASS
✓ HR         : PASS
✓ Luffy      : PASS
✓ zoro       : PASS
```

---

## Issues? Try This

### Issue: "Invalid credentials"

Check password is set:
```bash
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
user = User.objects.get(username='admin')
print(f"Has usable password: {user.has_usable_password()}")
# Should print: True
```

### Issue: "User not found"

List all users:
```bash
python manage.py shell
from django.contrib.auth import get_user_model
User = get_user_model()
print([u.username for u in User.objects.all()])
```

### Issue: Access token not working

Try refresh:
```bash
curl -X POST http://127.0.0.1:8000/api/v1/token/refresh/ \
  -H "Content-Type: application/json" \
  -d '{"refresh":"<refresh_token_here>"}'
```

---

## Success Indicators ✅

When login is working:

1. ✅ Can login via web UI
2. ✅ Can login via API (get access_token)
3. ✅ Can use token to access profile endpoint
4. ✅ All 4 users can login
5. ✅ Dashboard loads after login
6. ✅ Can see user information
7. ✅ Can logout without errors

---

## AWS Production Test

After deploying to AWS:

```bash
curl -X POST https://your-domain.com/api/v1/login/ \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123456"}'
```

If this works, you're good to go! 🚀

---

## Still Having Issues?

Check in this order:

1. ✅ Is backend running? → `python manage.py runserver`
2. ✅ Are migrations done? → `python manage.py migrate`
3. ✅ Does user exist? → `python manage.py shell` → `User.objects.all()`
4. ✅ Can they authenticate? → `authenticate(username='admin', password='admin123456')`
5. ✅ Is user active? → `user.is_active`
6. ✅ Is password set? → `user.has_usable_password()`

If all pass but still getting error:
- Check Django logs: `python manage.py runserver` shows full output
- Check frontend console (F12 → Console)
- Check API response in Network tab (F12 → Network)

---

**All tests passing? You're ready to deploy! 🚀**
