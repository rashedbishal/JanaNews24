import { useEffect, useState, type ReactNode } from 'react';
import {
    DndContext,
    KeyboardSensor,
    PointerSensor,
    closestCenter,
    useSensor,
    useSensors,
    type DragEndEvent,
} from '@dnd-kit/core';
import {
    SortableContext,
    arrayMove,
    sortableKeyboardCoordinates,
    useSortable,
    verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { router } from '@inertiajs/react';
import { GripVertical } from 'lucide-react';
import { useT } from '@/i18n';

type SortableItem = { id: string | number };

type Props<Item extends SortableItem> = {
    items: Item[];
    postUrl: string;
    renderItem: (item: Item) => ReactNode;
    orderKey?: string;
};

function SortableRow({
    id,
    children,
}: {
    id: string | number;
    children: ReactNode;
}) {
    const { t } = useT();
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging,
    } = useSortable({ id });

    return (
        <div
            ref={setNodeRef}
            style={{
                transform: CSS.Transform.toString(transform),
                transition,
            }}
            className={`flex items-center gap-3 rounded-md border bg-background p-3 ${
                isDragging ? 'z-10 opacity-60 shadow-lg' : ''
            }`}
        >
            <button
                type="button"
                {...attributes}
                {...listeners}
                aria-label={t('common.reorder')}
                className="-mx-1.5 grid size-8 shrink-0 cursor-grab touch-none place-items-center rounded-md text-muted-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring active:cursor-grabbing"
            >
                <GripVertical aria-hidden="true" className="size-5" />
            </button>
            <div className="min-w-0 flex-1">{children}</div>
        </div>
    );
}

export function SortableList<Item extends SortableItem>({
    items,
    postUrl,
    renderItem,
    orderKey = 'order',
}: Props<Item>) {
    const [orderedItems, setOrderedItems] = useState(items);
    const sensors = useSensors(
        useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        }),
    );

    useEffect(() => {
        setOrderedItems(items);
    }, [items]);

    function handleDragEnd(event: DragEndEvent): void {
        const { active, over } = event;

        if (!over || active.id === over.id) {
            return;
        }

        const oldIndex = orderedItems.findIndex(
            (item) => item.id === active.id,
        );
        const newIndex = orderedItems.findIndex((item) => item.id === over.id);

        if (oldIndex < 0 || newIndex < 0) {
            return;
        }

        const nextItems = arrayMove(orderedItems, oldIndex, newIndex);
        setOrderedItems(nextItems);
        router.post(
            postUrl,
            { [orderKey]: nextItems.map((item) => item.id) },
            {
                preserveScroll: true,
                onError: () => setOrderedItems(items),
            },
        );
    }

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
        >
            <SortableContext
                items={orderedItems.map((item) => item.id)}
                strategy={verticalListSortingStrategy}
            >
                <div className="space-y-2">
                    {orderedItems.map((item) => (
                        <SortableRow key={item.id} id={item.id}>
                            {renderItem(item)}
                        </SortableRow>
                    ))}
                </div>
            </SortableContext>
        </DndContext>
    );
}
