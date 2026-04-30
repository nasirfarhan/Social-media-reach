import { Module } from "@nestjs/common";
import { ServeStaticModule } from "@nestjs/serve-static";
import { join } from "path";
import { DiscoveryModule } from "./discovery/discovery.module";
import { OutreachModule } from "./outreach/outreach.module";

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(process.cwd(), "ui")
    }),
    DiscoveryModule,
    OutreachModule
  ]
})
export class AppModule {}
