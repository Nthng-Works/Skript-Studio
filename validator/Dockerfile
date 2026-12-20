FROM eclipse-temurin:25-jdk AS prepare
RUN apt-get update && apt-get install -y --no-install-recommends python3 curl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /opt/runtime
RUN mkdir -p /opt/plugins && curl -fsSL -A 'NthngWorks-SkriptStudio/2.0 (https://github.com/Nthng-Works/Skript-Studio)' 'https://fill-data.papermc.io/v1/objects/7b1ede07ecd07adea3b6fa1f6438a4e05c9ad7884306f9f91529e702be66c425/paper-26.3-277.jar' -o paper.jar && echo '7b1ede07ecd07adea3b6fa1f6438a4e05c9ad7884306f9f91529e702be66c425  paper.jar' | sha256sum -c -
RUN curl -fsSL 'https://github.com/SkriptLang/Skript/releases/download/2.17.2/Skript-2.17.2.jar' -o /opt/plugins/Skript.jar && curl -fsSL 'https://cdn.modrinth.com/data/a0tlbHZO/versions/FUHfTDWo/SkBee-3.26.0.jar' -o /opt/plugins/SkBee.jar && curl -fsSL 'https://github.com/SkriptLang/skript-reflect/releases/download/v2.6.3/skript-reflect-2.6.3.jar' -o /opt/plugins/skript-reflect.jar
COPY warm.py /opt/warm.py
ARG ACCEPT_MINECRAFT_EULA=false
RUN test "$ACCEPT_MINECRAFT_EULA" = true && python3 /opt/warm.py
RUN chmod -R a+rX /opt/runtime
COPY StudioHarness.java /opt/harness/StudioHarness.java
COPY plugin.yml /opt/harness/plugin.yml
RUN mkdir /opt/harness/classes && CP="$(find /opt/runtime/libraries -name '*.jar' -printf '%p:' )/opt/plugins/Skript.jar" && javac -cp "$CP" -d /opt/harness/classes /opt/harness/StudioHarness.java && cp /opt/harness/plugin.yml /opt/harness/classes/ && jar --create --file /opt/plugins/StudioHarness.jar -C /opt/harness/classes .

FROM eclipse-temurin:25-jre
RUN apt-get update && apt-get install -y --no-install-recommends python3 && rm -rf /var/lib/apt/lists/* && useradd --uid 10001 --create-home validator
COPY --from=prepare /opt/runtime /opt/runtime
COPY --from=prepare /opt/plugins /opt/plugins
COPY run.py /opt/run.py
WORKDIR /srv
USER 10001:10001
ENTRYPOINT ["python3","/opt/run.py"]
