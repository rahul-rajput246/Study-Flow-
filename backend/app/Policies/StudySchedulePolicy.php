<?php

namespace App\Policies;

use App\Models\StudySchedule;
use App\Models\User;

class StudySchedulePolicy
{
    public function view(User $user, StudySchedule $schedule): bool
    {
        return $user->id === $schedule->user_id;
    }

    public function update(User $user, StudySchedule $schedule): bool
    {
        return $user->id === $schedule->user_id;
    }

    public function delete(User $user, StudySchedule $schedule): bool
    {
        return $user->id === $schedule->user_id;
    }
}
