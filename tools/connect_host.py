# Used by connect-host.ps1. Takes the Overpay key from standard input and stores it as the Modal
# secret "overpay". The key is never printed, written to a file or passed as an argument.
import sys
import warnings

warnings.filterwarnings("ignore")
import modal
from modal.exception import AlreadyExistsError

NAME = "overpay"


def main():
    key = sys.stdin.buffer.read().decode("ascii", "strict").strip()
    if len(key) < 8 or any(c.isspace() for c in key):
        sys.exit("The saved key does not look right. Nothing was sent.")
    values = {"OVERPAY_TOKEN": key, "OVERPAY_ENABLED": "1"}
    try:
        modal.Secret.objects.create(NAME, values)
        print(f'Modal now has the secret "{NAME}".')
    except AlreadyExistsError:
        modal.Secret.from_name(NAME).update(values)
        print(f'The Modal secret "{NAME}" was there already and now holds the saved key.')


try:
    main()
except SystemExit:
    raise
except BaseException as problem:  # an error text could repeat what was sent
    sys.exit(f"Modal did not take it ({type(problem).__name__}). Nothing else was changed. You can run this again.")
