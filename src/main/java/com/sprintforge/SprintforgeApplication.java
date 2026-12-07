package com.sprintforge;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class SprintforgeApplication {

	public static void main(String[] args) {
		SpringApplication.run(SprintforgeApplication.class, args);
	}

}
