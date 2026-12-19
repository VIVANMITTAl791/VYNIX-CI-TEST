# Vynix CI Test Harness

Standalone **public test harness**, not the Vynix production application.

- Original VYNIX-AI repository remains private.
- No credentials, private signing keystores, Android APKs, .env files, full source tree or Git history are copied.
- Contains only reviewed voice text formatting logic and its tests, plus independent CI checks.
- A passing workflow here **does not** prove the private frontend, backend, APK, or physical microphone has passed tests.

Changes to this harness must be reviewed before porting to the private application.
