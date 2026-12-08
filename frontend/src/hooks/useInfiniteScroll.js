import { useEffect, useRef } from 'react';

export function useInfiniteScroll({ onIntersect, hasMore, isLoading }) {
  const targetRef = useRef(null);

  useEffect(() => {
    if (!hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          onIntersect();
        }
      },
      { threshold: 0.2, rootMargin: '200px' }
    );

    const currentTarget = targetRef.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
      observer.disconnect();
    };
  }, [onIntersect, hasMore, isLoading]);

  return targetRef;
}
