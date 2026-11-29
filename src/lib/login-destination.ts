/** Navigation only: database permissions, not this helper, enforce admin access. */
export function loginDestination(isSuperAdmin: boolean): '/admin' | '/dashboard' {
  return isSuperAdmin ? '/admin' : '/dashboard';
}
