import { useLayoutEffect, useRef, type HTMLAttributes } from 'react';

type Bounds = Pick<DOMRectReadOnly, 'left' | 'top' | 'width' | 'height'>;

type ContainerMetrics = {
    bounds: Pick<Bounds, 'left' | 'top'>;
    clientLeft: number;
    clientTop: number;
    scrollLeft: number;
    scrollTop: number;
};

type AdminTabIndicatorGeometry = Pick<Bounds, 'width' | 'height'> & {
    left: number;
    top: number;
};

function getAdminTabIndicatorGeometry(
    container: ContainerMetrics,
    activeTab: Bounds,
): AdminTabIndicatorGeometry {
    return {
        left:
            activeTab.left -
            container.bounds.left -
            container.clientLeft +
            container.scrollLeft,
        top:
            activeTab.top -
            container.bounds.top -
            container.clientTop +
            container.scrollTop,
        width: activeTab.width,
        height: activeTab.height,
    };
}

type Props = HTMLAttributes<HTMLDivElement>;

export function AdminAnimatedTabs({ children, ...props }: Props) {
    const containerRef = useRef<HTMLDivElement>(null);

    useLayoutEffect(() => {
        const container = containerRef.current;
        const indicator = container?.querySelector<HTMLElement>(
            ':scope > [data-admin-tab-indicator]',
        );

        if (!container || !indicator) {
            return;
        }

        const resizeObserver =
            typeof ResizeObserver === 'undefined'
                ? null
                : new ResizeObserver(updateIndicator);
        const mutationObserver = new MutationObserver(updateIndicator);

        function updateIndicator(): void {
            if (!container || !indicator) {
                return;
            }

            const activeTab = container.querySelector<HTMLElement>(
                ':scope > [data-admin-tab-trigger][aria-selected="true"], ' +
                    ':scope > [data-admin-tab-trigger][data-active="true"], ' +
                    ':scope > [data-admin-tab-trigger][data-variant="default"]',
            );

            if (!activeTab) {
                container.dataset.adminIndicatorReady = 'false';
                return;
            }

            const geometry = getAdminTabIndicatorGeometry(
                {
                    bounds: container.getBoundingClientRect(),
                    clientLeft: container.clientLeft,
                    clientTop: container.clientTop,
                    scrollLeft: container.scrollLeft,
                    scrollTop: container.scrollTop,
                },
                activeTab.getBoundingClientRect(),
            );

            const initialPosition =
                container.dataset.adminIndicatorReady !== 'true';

            if (initialPosition) {
                indicator.style.transition = 'none';
            }

            indicator.style.width = `${geometry.width + 4}px`;
            indicator.style.height = `${geometry.height + 4}px`;
            indicator.style.transform = `translate3d(${geometry.left - 2}px, ${geometry.top - 2}px, 0)`;
            container.dataset.adminIndicatorReady = 'true';

            if (initialPosition) {
                indicator.getBoundingClientRect();
                indicator.style.removeProperty('transition');
            }
        }

        mutationObserver.observe(container, {
            attributes: true,
            attributeFilter: ['aria-selected', 'data-active', 'data-variant'],
            childList: true,
            subtree: true,
        });

        if (resizeObserver) {
            resizeObserver.observe(container);
            container
                .querySelectorAll<HTMLElement>('[data-admin-tab-trigger]')
                .forEach((trigger) => resizeObserver.observe(trigger));
        }

        window.addEventListener('resize', updateIndicator);
        container.addEventListener('scroll', updateIndicator, {
            passive: true,
        });
        updateIndicator();

        return () => {
            mutationObserver.disconnect();
            resizeObserver?.disconnect();
            window.removeEventListener('resize', updateIndicator);
            container.removeEventListener('scroll', updateIndicator);
        };
    }, []);

    return (
        <div
            {...props}
            ref={containerRef}
            data-admin-tablist
            data-admin-indicator-ready="false"
        >
            <span aria-hidden="true" data-admin-tab-indicator />
            {children}
        </div>
    );
}
