'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';

type CourseAccessState = {
  hasAccess: boolean;
  checkingAccess: boolean;
};

export function useCourseAccess(courseId?: string | null): CourseAccessState {
  const { data: session, status } = useSession();
  const [hasAccess, setHasAccess] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(true);

  useEffect(() => {
    if (status === 'loading') return;

    if (!courseId || !session) {
      setHasAccess(false);
      setCheckingAccess(false);
      return;
    }

    if (session.user?.role === 'admin') {
      setHasAccess(true);
      setCheckingAccess(false);
      return;
    }

    let cancelled = false;

    async function check() {
      try {
        const res = await fetch(`/api/enrollments/check?courseId=${courseId}`);
        const data = await res.json();
        if (!cancelled) {
          setHasAccess(data.hasAccess);
        }
      } catch (err) {
        console.error(err);
        if (!cancelled) setHasAccess(false);
      } finally {
        if (!cancelled) setCheckingAccess(false);
      }
    }

    check();

    return () => { cancelled = true; };
  }, [courseId, session, status]);

  return { hasAccess, checkingAccess };
}
