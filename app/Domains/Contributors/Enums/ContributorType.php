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
        return match ($this) {
            self::StaffReporter => 'স্টাফ রিপোর্টার',
            self::DistrictCorrespondent => 'জেলা প্রতিনিধি',
            self::GuestWriter => 'অতিথি লেখক',
            self::Columnist => 'কলাম লেখক',
            self::Agency => 'সংবাদ সংস্থা',
            self::Photographer => 'ফটোসাংবাদিক',
        };
    }
}
