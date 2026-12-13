package com.santapost;

import org.springframework.boot.SpringApplication;

public class TestSantaPostApplication {

	public static void main(String[] args) {
		SpringApplication.from(SantaPostApplication::main).with(TestcontainersConfiguration.class).run(args);
	}

}
