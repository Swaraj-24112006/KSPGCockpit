from rest_framework.throttling import UserRateThrottle


class GateScanThrottle(UserRateThrottle):
    scope = "gate_scan"


class SignoffThrottle(UserRateThrottle):
    scope = "signoff"


class PinVerifyThrottle(UserRateThrottle):
    scope = "pin_verify"
