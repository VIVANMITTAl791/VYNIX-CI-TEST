"""Read-only public /health smoke check. Never uses credentials or owner data."""
import json
import os
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

origin = os.environ["VYNIX_API_ORIGIN"].rstrip("/")
if not origin.startswith("https://"):
    raise SystemExit("Only HTTPS endpoints are allowed")
url = origin + "/health"
for attempt in range(1, 5):
    try:
        with urlopen(Request(url, headers={"Accept": "application/json"}), timeout=55) as response:
            if response.status != 200:
                raise RuntimeError(f"Health endpoint status {response.status}")
            data = json.loads(response.read(4096).decode("utf-8"))
            if data.get("status") != "ok":
                raise RuntimeError("Backend did not return status=ok")
            print("Vynix deployed backend public health passed")
            sys.exit(0)
    except (URLError, HTTPError, TimeoutError, ValueError, RuntimeError) as exc:
        print(f"Attempt {attempt}/4 unsuccessful: {type(exc).__name__}", flush=True)
        if attempt == 4:
            raise
        time.sleep(6)
