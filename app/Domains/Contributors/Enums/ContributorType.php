<?php

namespace App\Domains\Contributors\Enums;

enum ContributorType: string
{
    case StaffReporter = 'staff_reporter';
    case DistrictCorrespondent = 'district_correspondent';
    case GuestWriter = 'guest_writer';
    case Columnist = 'columnist';
    case Agency = 'agency';
    case Photographer = 'photographer';

    public function label(): string
    {
        return __("admin.enums.contributor_type.{$this->value}");
    }
}
