import { useState, type ReactElement } from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { useT } from '@/i18n';

type CommonProps = {
    title: string;
    description: string;
    descriptionClassName?: string;
    confirmLabel?: string;
    cancelLabel?: string;
    onConfirm: () => void;
};

type TriggeredProps = CommonProps & {
    trigger: ReactElement;
    open?: never;
    onOpenChange?: never;
};

type ControlledProps = CommonProps & {
    trigger?: never;
    open: boolean;
    onOpenChange: (open: boolean) => void;
};

type Props = TriggeredProps | ControlledProps;

function isControlledProps(props: Props): props is ControlledProps {
    return props.open !== undefined && typeof props.onOpenChange === 'function';
}

export function ConfirmDialog(props: Props) {
    const [open, setOpen] = useState(false);
    const { t } = useT();

    function setDialogOpen(nextOpen: boolean): void {
        if (isControlledProps(props)) {
            props.onOpenChange(nextOpen);
        } else {
            setOpen(nextOpen);
        }
    }

    function confirm(): void {
        props.onConfirm();
        setDialogOpen(false);
    }

    return (
        <Dialog
            open={isControlledProps(props) ? props.open : open}
            onOpenChange={setDialogOpen}
        >
            {'trigger' in props && props.trigger && (
                <DialogTrigger asChild>{props.trigger}</DialogTrigger>
            )}
            <DialogContent
                closeLabel={t('common.close')}
                className="admin-confirm-dialog"
                role="alertdialog"
            >
                <DialogHeader>
                    <DialogTitle>{props.title}</DialogTitle>
                    <DialogDescription className={props.descriptionClassName}>
                        {props.description}
                    </DialogDescription>
                </DialogHeader>
                <DialogFooter>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => setDialogOpen(false)}
                    >
                        {props.cancelLabel ?? t('form.cancel')}
                    </Button>
                    <Button
                        type="button"
                        variant="destructive"
                        onClick={confirm}
                    >
                        {props.confirmLabel ?? t('form.confirm')}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
