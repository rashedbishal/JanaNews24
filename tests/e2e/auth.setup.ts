import { test as setup } from '@playwright/test';
import {
    authState,
    loginReader,
    loginStaff,
    readers,
    staff,
} from './support/helpers';

const staffSessions = [
    [staff.superAdmin, authState.superAdmin],
    [staff.superAdminBn, authState.superAdminBn],
    [staff.broad, authState.broad],
    [staff.viewOnly, authState.viewOnly],
    [staff.noGrants, authState.noGrants],
    [staff.editWithoutView, authState.editWithoutView],
] as const;

for (const [email, file] of staffSessions) {
    setup(`sign in ${email}`, async ({ page }) => {
        await loginStaff(page, email);
        await page.context().storageState({ path: file });
    });
}

for (const [email, file] of [
    [readers.verified, authState.reader],
    [readers.fresh, authState.readerFresh],
] as const) {
    setup(`sign in ${email}`, async ({ page }) => {
        await loginReader(page, email);
        await page.context().storageState({ path: file });
    });
}
