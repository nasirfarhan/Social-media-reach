import { Body, Controller, Post } from "@nestjs/common";
import { SendEmailDto } from "./dto/send-email.dto";
import { EmailService } from "./email.service";

@Controller("outreach")
export class OutreachController {
  private readonly emailService = new EmailService();

  @Post("send-email")
  async sendEmail(@Body() body: SendEmailDto): Promise<{ messageId: string }> {
    return this.emailService.sendEmail(body);
  }
}
