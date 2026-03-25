import os
import ssl


if os.getenv("DEEPFACE_INSECURE_SSL") == "1":
    ssl._create_default_https_context = ssl._create_unverified_context

    try:
        import urllib3

        urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)
    except Exception:
        pass

    try:
        import requests

        _original_request = requests.sessions.Session.request

        def _insecure_request(self, method, url, **kwargs):
            kwargs.setdefault("verify", False)
            return _original_request(self, method, url, **kwargs)

        requests.sessions.Session.request = _insecure_request
    except Exception:
        pass
