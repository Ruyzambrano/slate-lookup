export function getVerificationStatus(officerOrPsc) {
  const details = officerOrPsc.identity_verification_details;

  if (!details) {
    return { status: 'UNVERIFIED', color: 'red', label: 'Unverified' };
  }

  if (details.appointment_verification_start_on || details.identity_verified_on) {
    return {
      status: 'VERIFIED',
      color: 'green',
      label: details.identity_verified_on
        ? `Verified (${details.identity_verified_on})`
        : `Verified ${details.appointment_verification_start_on}`
    };
  }

  if (details.appointment_verification_statement_due_on) {
    const dueDate = new Date(details.appointment_verification_statement_due_on);
    if (dueDate > new Date()) {
      return {
        status: 'PENDING',
        color: 'yellow',
        label: `Pending (Due ${details.appointment_verification_statement_due_on})`
      };
    }
  }

  return { status: 'UNVERIFIED', color: 'red', label: 'Unverified / Overdue' };
}