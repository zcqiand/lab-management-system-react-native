import {setBackendKeyReader} from '../../src/config/app-config';

export function wireTestBackend(): void {
  setBackendKeyReader(() => 'aspnetcore');
}
