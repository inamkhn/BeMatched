import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import helmet from 'helmet';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';

async function bootstrap() {
    const app = await NestFactory.create(AppModule);

    // Winston Logger
    app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));

    // Global Validation Pipe
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
        }),
    );

    // Global Exception Filter
    app.useGlobalFilters(new AllExceptionsFilter());

    // Security - Helmet
    app.use(
        helmet({
            contentSecurityPolicy: process.env.NODE_ENV === 'production' ? undefined : false,
            crossOriginEmbedderPolicy: false,
        }),
    );

    // CORS
    app.enableCors({
        origin: process.env.CORS_ORIGIN || '*',
        credentials: true,
    });

    const port = process.env.PORT || 3000;
    await app.listen(port);
    console.log(`Application is running on: http://localhost:${port}`);
    console.log(`GraphQL Playground: http://localhost:${port}/graphql`);
}
bootstrap();
