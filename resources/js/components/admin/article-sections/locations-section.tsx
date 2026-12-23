import { useT } from '@/i18n';
import { SelectField } from '@/components/admin/form-field';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import type { LocationDraft, SectionProps } from './types';

export function LocationsSection({
    draft,
    update,
    errorFor,
    errors,
    divisions,
    districts,
    upazilas,
}: SectionProps & {
    /** Row errors are keyed by position, so the whole map is needed. */
    errors: Record<string, string>;
    divisions: { id: number; name: string }[];
    districts: { id: number; division_id: number; name: string }[];
    upazilas: { id: number; district_id: number; name: string }[];
}) {
    const { t } = useT();
    function updateLocation(index: number, next: LocationDraft): void {
        update(
            'locations',
            draft.locations.map((location, locationIndex) =>
                locationIndex === index ? next : location,
            ),
        );
    }

    return (
        <section
            data-admin-article-card="locations"
            className="space-y-4 rounded-lg border p-5"
        >
            <div className="flex items-center justify-between">
                <h2 className="font-semibold">
                    {t('articles.message_3aca3dabe4')}
                </h2>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() =>
                        update('locations', [
                            ...draft.locations,
                            {
                                division_id: '',
                                district_id: '',
                                upazila_id: '',
                            },
                        ])
                    }
                >
                    <Plus className="mr-2 size-4" />
                    {t('articles.message_f749a0177c')}
                </Button>
            </div>
            {draft.locations.map((location, locationIndex) => {
                const districtOptions = districts.filter(
                    (district) =>
                        String(district.division_id) === location.division_id,
                );
                const upazilaOptions = upazilas.filter(
                    (upazila) =>
                        String(upazila.district_id) === location.district_id,
                );

                return (
                    <div
                        data-admin-article-location
                        key={locationIndex}
                        className="space-y-3 rounded-md border p-3"
                    >
                        <SelectField
                            id={`division-${locationIndex}`}
                            name={`locations[${locationIndex}][division_id]`}
                            label={t('articles.division')}
                            value={location.division_id}
                            options={divisions.map((division) => ({
                                value: String(division.id),
                                label: division.name,
                            }))}
                            onChange={(event) =>
                                updateLocation(locationIndex, {
                                    division_id: event.currentTarget.value,
                                    district_id: '',
                                    upazila_id: '',
                                })
                            }
                            error={
                                errors[`locations.${locationIndex}.division_id`]
                            }
                        />
                        <SelectField
                            id={`district-${locationIndex}`}
                            name={`locations[${locationIndex}][district_id]`}
                            label={t('articles.message_3d7e903453')}
                            value={location.district_id}
                            options={districtOptions.map((district) => ({
                                value: String(district.id),
                                label: district.name,
                            }))}
                            onChange={(event) =>
                                updateLocation(locationIndex, {
                                    ...location,
                                    district_id: event.currentTarget.value,
                                    upazila_id: '',
                                })
                            }
                            error={
                                errors[`locations.${locationIndex}.district_id`]
                            }
                        />
                        <SelectField
                            id={`upazila-${locationIndex}`}
                            name={`locations[${locationIndex}][upazila_id]`}
                            label={t('articles.message_5dbb7579d9')}
                            value={location.upazila_id}
                            options={upazilaOptions.map((upazila) => ({
                                value: String(upazila.id),
                                label: upazila.name,
                            }))}
                            onChange={(event) =>
                                updateLocation(locationIndex, {
                                    ...location,
                                    upazila_id: event.currentTarget.value,
                                })
                            }
                            error={
                                errors[`locations.${locationIndex}.upazila_id`]
                            }
                        />
                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                                update(
                                    'locations',
                                    draft.locations.filter(
                                        (_, index) => index !== locationIndex,
                                    ),
                                )
                            }
                        >
                            {t('articles.message_366022ff93')}
                        </Button>
                    </div>
                );
            })}
            {errorFor('locations') && (
                <p role="alert" className="text-sm text-destructive">
                    {errorFor('locations')}
                </p>
            )}
        </section>
    );
}
