import { Component } from '@angular/core';
import { ProfileSection } from './components/profile-section/profile-section';
import { PreferencesSection } from './components/preferences-section/preferences-section';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ProfileSection, PreferencesSection],
  templateUrl: './settings.html',
  styleUrl: './settings.scss',
})
export class Settings {}
