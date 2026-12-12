<?php

namespace App\Domains\Advertising\Actions;

use App\Domains\Advertising\Models\AdCampaign;
use App\Domains\Advertising\Models\AdNetwork;
use App\Domains\Advertising\Models\AdPlacement;
use App\Domains\Advertising\Models\Advertisement;
use App\Domains\Advertising\Services\AdResolver;
use App\Domains\Audit\Services\AuditLogger;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;

class ManageAdvertising
{
    public function __construct(
        private readonly AuditLogger $auditLogger,
        private readonly AdResolver $adResolver,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     */
    public function saveCampaign(?AdCampaign $campaign, array $data, int $userId): AdCampaign
    {
        return DB::transaction(function () use ($campaign, $data, $userId): AdCampaign {
            $campaign ??= new AdCampaign;
            $old = $campaign->exists ? $this->snapshot($campaign) : null;
            $campaign->fill([
                ...$data,
                'created_by' => $campaign->created_by ?? $userId,
            ])->save();
            $this->record('ad_campaign', $campaign, $old, $this->snapshot($campaign));

            return $campaign;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function saveNetwork(?AdNetwork $network, array $data): AdNetwork
    {
        return DB::transaction(function () use ($network, $data): AdNetwork {
            $network ??= new AdNetwork;
            $old = $network->exists ? $this->snapshot($network) : null;
            $network->fill($data)->save();
            $this->record('ad_network', $network, $old, $this->snapshot($network));

            return $network;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function saveAdvertisement(?Advertisement $advertisement, array $data): Advertisement
    {
        return DB::transaction(function () use ($advertisement, $data): Advertisement {
            $advertisement ??= new Advertisement;
            $old = $advertisement->exists ? $this->snapshot($advertisement) : null;
            $advertisement->fill($data)->save();
            $this->record('advertisement', $advertisement, $old, $this->snapshot($advertisement));

            return $advertisement;
        });
    }

    /**
     * @param  array<string, mixed>  $data
     */
    public function savePlacement(?AdPlacement $placement, array $data): AdPlacement
    {
        return DB::transaction(function () use ($placement, $data): AdPlacement {
            $placement ??= new AdPlacement;
            $old = $placement->exists ? $this->snapshot($placement) : null;
            $placement->fill($data)->save();
            $this->record('ad_placement', $placement, $old, $this->snapshot($placement));

            return $placement;
        });
    }

    public function delete(AdCampaign|AdNetwork|Advertisement|AdPlacement $model): void
    {
        DB::transaction(function () use ($model): void {
            $old = $this->snapshot($model);
            $type = match (true) {
                $model instanceof AdCampaign => 'ad_campaign',
                $model instanceof AdNetwork => 'ad_network',
                $model instanceof Advertisement => 'advertisement',
                $model instanceof AdPlacement => 'ad_placement',
            };
            $this->record($type, $model, $old, null);
            $model->delete();
        });
    }

    /**
     * @return array<string, mixed>
     */
    private function snapshot(Model $model): array
    {
        return $model->only($model->getFillable());
    }

    /**
     * @param  array<string, mixed>|null  $old
     * @param  array<string, mixed>|null  $new
     */
    private function record(string $type, Model $model, ?array $old, ?array $new): void
    {
        $this->auditLogger->log($type.'.'.($new === null ? 'deleted' : ($old === null ? 'created' : 'updated')), $model, $old, $new);
        $this->adResolver->clearCache();
    }
}
