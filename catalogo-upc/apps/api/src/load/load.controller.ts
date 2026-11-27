import { Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../auth/decorators/public.decorator';
import { SkipJwtSecret } from '../auth/decorators/skip-jwt-secret.decorator';
import { LoadSummary } from './load-summary';
import { LoadService } from './load.service';

/** POST /load: carga inicial sin token, para facilitar la instalación (PDF HU-01, notas técnicas). */
@Public()
@SkipJwtSecret()
@Controller('load')
export class LoadController {
  constructor(private readonly loadService: LoadService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  run(): Promise<LoadSummary> {
    return this.loadService.run();
  }
}
